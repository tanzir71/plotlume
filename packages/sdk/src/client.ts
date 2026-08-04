import {
  apiErrorEnvelopeSchema,
  createChartRequestSchema,
  createChartResponseSchema,
  getChartResponseSchema,
  normalizeDataset,
  PlotlumeValidationError,
  usageResponseSchema,
  type CreateChartRequest,
  type CreateChartResponse,
  type GetChartResponse,
  type UsageResponse,
} from '@plotlume/contracts';

import { PlotlumeError } from './errors.js';

const DEFAULT_API_BASE_URL = 'https://api.plotlume.com';
const DEFAULT_TIMEOUT_MS = 30_000;

export interface PlotlumeClientOptions {
  apiKey: string;
  apiBaseUrl?: string;
  fetch?: typeof globalThis.fetch;
  timeoutMs?: number;
  dangerouslyAllowBrowser?: boolean;
}

export interface RequestOptions {
  signal?: AbortSignal;
}

interface ResponseSchema<Output> {
  safeParse(input: unknown): { success: true; data: Output } | { success: false; error: unknown };
}

function normalizedApiBaseUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch (cause) {
    throw new TypeError('apiBaseUrl must be an absolute HTTP or HTTPS URL', { cause });
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new TypeError('apiBaseUrl must use HTTP or HTTPS');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new TypeError('apiBaseUrl must not contain credentials, a query, or a fragment');
  }
  url.pathname = url.pathname.replace(/\/+$/, '');
  return url.toString().replace(/\/$/, '');
}

function validTimeout(value: number): number {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new RangeError('timeoutMs must be a positive safe integer');
  }
  return value;
}

function encodedId(id: string): string {
  const normalized = id.trim();
  if (normalized.length === 0) throw new TypeError('Chart id must not be empty');
  return encodeURIComponent(normalized);
}

export class Plotlume {
  readonly #apiKey: string;
  readonly #apiBaseUrl: string;
  readonly #fetch: typeof globalThis.fetch;
  readonly #timeoutMs: number;

  readonly charts = {
    create: (input: CreateChartRequest, options?: RequestOptions): Promise<CreateChartResponse> =>
      this.createChart(input, options),
    get: (id: string, options?: RequestOptions): Promise<GetChartResponse> =>
      this.getChart(id, options),
    delete: (id: string, options?: RequestOptions): Promise<void> => this.deleteChart(id, options),
  };

  readonly usage = {
    get: (options?: RequestOptions): Promise<UsageResponse> => this.getUsage(options),
  };

  constructor(options: PlotlumeClientOptions) {
    if (typeof window !== 'undefined' && !options.dangerouslyAllowBrowser) {
      throw new Error(
        'Plotlume API keys are secret. Set dangerouslyAllowBrowser only if you accept exposing the key.',
      );
    }
    if (options.apiKey.trim().length === 0) throw new TypeError('apiKey must not be empty');
    const fetchImplementation = options.fetch ?? globalThis.fetch;
    if (typeof fetchImplementation !== 'function') {
      throw new TypeError('A Fetch API implementation is required');
    }

    this.#apiKey = options.apiKey;
    this.#apiBaseUrl = normalizedApiBaseUrl(options.apiBaseUrl ?? DEFAULT_API_BASE_URL);
    this.#fetch = fetchImplementation;
    this.#timeoutMs = validTimeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  }

  createChart(
    input: CreateChartRequest,
    options: RequestOptions = {},
  ): Promise<CreateChartResponse> {
    const parsedInput = createChartRequestSchema.safeParse(input);
    if (!parsedInput.success) {
      return Promise.reject(
        new PlotlumeError('Invalid create-chart input', {
          code: 'validation_error',
          details: parsedInput.error.issues.map((issue) => ({
            path: issue.path.join('.') || '$',
            message: issue.message,
          })),
          cause: parsedInput.error,
        }),
      );
    }
    try {
      normalizeDataset(parsedInput.data.data);
    } catch (cause) {
      if (cause instanceof PlotlumeValidationError) {
        return Promise.reject(
          new PlotlumeError(cause.message, {
            code: 'validation_error',
            ...(cause.details.length === 0 ? {} : { details: [...cause.details] }),
            cause,
          }),
        );
      }
      throw cause;
    }
    return this.#request('/v1/charts', createChartResponseSchema, options, {
      method: 'POST',
      body: JSON.stringify(parsedInput.data),
    });
  }

  getChart(id: string, options: RequestOptions = {}): Promise<GetChartResponse> {
    return this.#request(`/v1/charts/${encodedId(id)}`, getChartResponseSchema, options);
  }

  getUsage(options: RequestOptions = {}): Promise<UsageResponse> {
    return this.#request('/v1/usage', usageResponseSchema, options);
  }

  async deleteChart(id: string, options: RequestOptions = {}): Promise<void> {
    await this.#request(`/v1/charts/${encodedId(id)}`, undefined, options, { method: 'DELETE' });
  }

  async #request<ResponseBody>(
    path: string,
    schema: ResponseSchema<ResponseBody> | undefined,
    options: RequestOptions,
    init: RequestInit = {},
  ): Promise<ResponseBody> {
    const requestController = new AbortController();
    let timedOut = false;
    const onCallerAbort = () => requestController.abort(options.signal?.reason);
    if (options.signal?.aborted) onCallerAbort();
    else options.signal?.addEventListener('abort', onCallerAbort, { once: true });
    const timeout = setTimeout(() => {
      timedOut = true;
      requestController.abort(new DOMException('Plotlume request timed out', 'TimeoutError'));
    }, this.#timeoutMs);

    try {
      const headers = new Headers(init.headers);
      headers.set('Authorization', `Bearer ${this.#apiKey}`);
      headers.set('Accept', 'application/json');
      if (init.body !== undefined) headers.set('Content-Type', 'application/json');
      const response = await this.#fetch(`${this.#apiBaseUrl}${path}`, {
        ...init,
        headers,
        signal: requestController.signal,
      });

      if (!response.ok) {
        const payload = await this.#readJson(response);
        const parsedError = apiErrorEnvelopeSchema.safeParse(payload);
        if (parsedError.success) {
          const apiError = parsedError.data.error;
          throw new PlotlumeError(apiError.message, {
            code: apiError.code,
            status: response.status,
            ...(apiError.requestId === undefined ? {} : { requestId: apiError.requestId }),
            ...(apiError.details === undefined ? {} : { details: apiError.details }),
          });
        }
        throw new PlotlumeError(`Plotlume API request failed with status ${response.status}`, {
          code: 'internal_error',
          status: response.status,
        });
      }

      if (schema === undefined) return undefined as ResponseBody;
      const payload = await this.#readJson(response);
      const parsedResponse = schema.safeParse(payload);
      if (!parsedResponse.success) {
        throw new PlotlumeError('Plotlume API returned an invalid response', {
          code: 'invalid_response',
          status: response.status,
          cause: parsedResponse.error,
        });
      }
      return parsedResponse.data;
    } catch (cause) {
      if (cause instanceof PlotlumeError) throw cause;
      if (requestController.signal.aborted) {
        throw new PlotlumeError(
          timedOut ? 'Plotlume request timed out' : 'Plotlume request was aborted',
          { code: timedOut ? 'request_timeout' : 'request_aborted', cause },
        );
      }
      throw new PlotlumeError('Unable to reach the Plotlume API', {
        code: 'network_error',
        cause,
      });
    } finally {
      clearTimeout(timeout);
      options.signal?.removeEventListener('abort', onCallerAbort);
    }
  }

  async #readJson(response: Response): Promise<unknown> {
    try {
      return await response.json();
    } catch (cause) {
      if (!response.ok) return undefined;
      throw new PlotlumeError('Plotlume API returned malformed JSON', {
        code: 'invalid_response',
        status: response.status,
        cause,
      });
    }
  }
}
