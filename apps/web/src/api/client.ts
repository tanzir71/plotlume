import {
  chartSpecV1Schema,
  createChartRequestSchema,
  createChartResponseSchema,
  generatedCardSchema,
  type CreateChartRequest,
  type CreateChartResponse,
  type InputData,
} from '@plotlume/contracts';

type Fetcher = typeof fetch;

export interface ApiKeyRecord {
  id: string;
  prefix: string;
  label: string;
  createdAt: number;
  revokedAt: number | null;
}

export interface CreatedApiKey extends ApiKeyRecord {
  key: string;
}

export interface UsageResponse {
  credits: number;
  reservedCredits: number;
  totalCreditsCharged: number;
  generations: number;
}

export interface StoredChartResponse {
  id: string;
  chart: CreateChartResponse['chart'];
  card: CreateChartResponse['card'];
  embed_url: string;
  created_at: number;
}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Invalid API response');
  }
  return value as Record<string, unknown>;
}

function requiredString(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0) throw new Error('Invalid API response');
  return value;
}

function requiredNumber(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('Invalid API response');
  return value;
}

async function requestJson(url: string, init: RequestInit, fetcher: Fetcher): Promise<unknown> {
  const response = await fetcher(url, init);
  if (!response.ok) throw new Error('API request failed');
  return response.json();
}

function clerkHeaders(token: string, json = false): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  };
}

function apiKeyHeaders(apiKey: string): Record<string, string> {
  return { Authorization: `Bearer ${apiKey}` };
}

export function parseChartInput(format: 'json' | 'csv', content: string): InputData {
  if (format === 'csv') return { format, content };
  let parsed: unknown;
  try {
    parsed = JSON.parse(content) as unknown;
  } catch {
    throw new Error('JSON data must be valid JSON.');
  }
  const rows = Array.isArray(parsed)
    ? parsed
    : typeof parsed === 'object' &&
        parsed !== null &&
        Array.isArray((parsed as { data?: unknown }).data)
      ? (parsed as { data: unknown[] }).data
      : null;
  if (!rows) throw new Error('JSON data must be an array or a { data: [...] } wrapper.');
  const request = createChartRequestSchema.safeParse({
    prompt: 'Validate rows',
    mode: 'flash',
    data: { format, rows },
  });
  if (!request.success) throw new Error('JSON data contains unsupported values.');
  return request.data.data;
}

export async function createChart(
  auth: { apiBaseUrl: string; apiKey: string },
  input: CreateChartRequest,
  fetcher: Fetcher = fetch,
): Promise<CreateChartResponse> {
  const request = createChartRequestSchema.parse(input);
  const payload = await requestJson(
    `${auth.apiBaseUrl}/v1/charts`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${auth.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    },
    fetcher,
  );
  const parsed = createChartResponseSchema.safeParse(payload);
  if (!parsed.success) throw new Error('Invalid chart response');
  return parsed.data;
}

export async function bootstrapAccount(
  apiBaseUrl: string,
  token: string,
  fetcher: Fetcher = fetch,
) {
  const payload = record(
    await requestJson(
      `${apiBaseUrl}/internal/bootstrap`,
      { method: 'POST', headers: clerkHeaders(token) },
      fetcher,
    ),
  );
  return {
    id: requiredString(payload['id']),
    credits: requiredNumber(payload['credits']),
    reservedCredits: requiredNumber(payload['reservedCredits']),
  };
}

function parseApiKey(value: unknown, includeRaw = false): ApiKeyRecord | CreatedApiKey {
  const payload = record(value);
  const key = {
    id: requiredString(payload['id']),
    prefix: requiredString(payload['prefix']),
    label: requiredString(payload['label']),
    createdAt: requiredNumber(payload['createdAt']),
    revokedAt:
      payload['revokedAt'] === null || payload['revokedAt'] === undefined
        ? null
        : requiredNumber(payload['revokedAt']),
  };
  return includeRaw ? { ...key, key: requiredString(payload['key']) } : key;
}

export async function listApiKeys(
  apiBaseUrl: string,
  token: string,
  fetcher: Fetcher = fetch,
): Promise<ApiKeyRecord[]> {
  const payload = record(
    await requestJson(
      `${apiBaseUrl}/internal/api-keys`,
      { method: 'GET', headers: clerkHeaders(token) },
      fetcher,
    ),
  );
  if (!Array.isArray(payload['keys'])) throw new Error('Invalid API response');
  return payload['keys'].map((item) => parseApiKey(item) as ApiKeyRecord);
}

export async function createApiKey(
  apiBaseUrl: string,
  token: string,
  label: string,
  fetcher: Fetcher = fetch,
): Promise<CreatedApiKey> {
  return parseApiKey(
    await requestJson(
      `${apiBaseUrl}/internal/api-keys`,
      { method: 'POST', headers: clerkHeaders(token, true), body: JSON.stringify({ label }) },
      fetcher,
    ),
    true,
  ) as CreatedApiKey;
}

export async function revokeApiKey(
  apiBaseUrl: string,
  token: string,
  id: string,
  fetcher: Fetcher = fetch,
): Promise<void> {
  const response = await fetcher(`${apiBaseUrl}/internal/api-keys/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: clerkHeaders(token),
  });
  if (!response.ok) throw new Error('API request failed');
}

export async function getChart(
  apiBaseUrl: string,
  apiKey: string,
  id: string,
  fetcher: Fetcher = fetch,
): Promise<StoredChartResponse> {
  const payload = record(
    await requestJson(
      `${apiBaseUrl}/v1/charts/${encodeURIComponent(id)}`,
      { method: 'GET', headers: apiKeyHeaders(apiKey) },
      fetcher,
    ),
  );
  const chart = chartSpecV1Schema.safeParse(payload['chart']);
  const card = generatedCardSchema.safeParse(payload['card']);
  if (!chart.success || !card.success) throw new Error('Invalid chart response');
  return {
    id: requiredString(payload['id']),
    chart: chart.data,
    card: card.data,
    embed_url: requiredString(payload['embed_url']),
    created_at: requiredNumber(payload['created_at']),
  };
}

export async function deleteChart(
  apiBaseUrl: string,
  apiKey: string,
  id: string,
  fetcher: Fetcher = fetch,
): Promise<void> {
  const response = await fetcher(`${apiBaseUrl}/v1/charts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: apiKeyHeaders(apiKey),
  });
  if (!response.ok) throw new Error('API request failed');
}

export async function getUsage(
  apiBaseUrl: string,
  apiKey: string,
  fetcher: Fetcher = fetch,
): Promise<UsageResponse> {
  const payload = record(
    await requestJson(
      `${apiBaseUrl}/v1/usage`,
      { method: 'GET', headers: apiKeyHeaders(apiKey) },
      fetcher,
    ),
  );
  return {
    credits: requiredNumber(payload['credits']),
    reservedCredits: requiredNumber(payload['reservedCredits']),
    totalCreditsCharged: requiredNumber(payload['totalCreditsCharged']),
    generations: requiredNumber(payload['generations']),
  };
}

export function sanitizeApiError(_error: unknown): string {
  return 'The request could not be completed. Check your data and try again.';
}
