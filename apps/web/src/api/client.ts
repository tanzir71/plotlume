export interface CreateChartInput {
  prompt: string;
  format: 'json' | 'csv';
  data: string;
  model: 'flash' | 'pro';
}

interface ClientAuth {
  apiBaseUrl: string;
  apiKey?: string | null;
  token?: string | null;
}

type Fetcher = (input: string, init?: RequestInit) => Promise<Pick<Response, 'ok' | 'json'>>;

export async function createChart(
  auth: ClientAuth,
  input: CreateChartInput,
  fetcher: Fetcher = fetch,
): Promise<unknown> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth.token) headers['Authorization'] = `Bearer ${auth.token}`;
  if (auth.apiKey) headers['X-Plotlume-Key'] = auth.apiKey;
  const response = await fetcher(`${auth.apiBaseUrl}/v1/charts`, {
    method: 'POST',
    headers,
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error('Chart request failed');
  return response.json();
}

export function sanitizeApiError(_error: unknown): string {
  return 'The request could not be completed. Check your data and try again.';
}
