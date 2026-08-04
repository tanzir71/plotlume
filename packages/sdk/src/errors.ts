import type { ApiErrorCode, ApiErrorEnvelope } from '@plotlume/contracts';

export type PlotlumeClientErrorCode =
  'invalid_response' | 'network_error' | 'request_aborted' | 'request_timeout';

export type PlotlumeErrorCode = ApiErrorCode | PlotlumeClientErrorCode;
export type PlotlumeErrorDetails = NonNullable<ApiErrorEnvelope['error']['details']>;

export interface PlotlumeErrorOptions {
  code: PlotlumeErrorCode;
  status?: number;
  requestId?: string;
  details?: PlotlumeErrorDetails;
  cause?: unknown;
}

export class PlotlumeError extends Error {
  readonly code: PlotlumeErrorCode;
  readonly status: number | undefined;
  readonly requestId: string | undefined;
  readonly details: PlotlumeErrorDetails | undefined;

  constructor(message: string, options: PlotlumeErrorOptions) {
    super(message, { cause: options.cause });
    this.name = 'PlotlumeError';
    this.code = options.code;
    this.status = options.status;
    this.requestId = options.requestId;
    this.details = options.details;
  }
}
