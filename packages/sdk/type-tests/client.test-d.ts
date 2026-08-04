import type {
  CreateChartRequest,
  CreateChartResponse,
  GetChartResponse,
  UsageResponse,
} from '@plotlume/contracts';
import type { Plotlume, PlotlumeClientOptions, RequestOptions } from '@plotlume/sdk/client';

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends <Value>() => Value extends Right ? 1 : 2
    ? true
    : false;
type Expect<Value extends true> = Value;

type ExpectedOptions = {
  apiKey: string;
  apiBaseUrl?: string;
  fetch?: typeof globalThis.fetch;
  timeoutMs?: number;
  dangerouslyAllowBrowser?: boolean;
};

export type PlotlumeClientOptionsIsPublic = Expect<Equal<PlotlumeClientOptions, ExpectedOptions>>;
export type RequestSignalIsPublic = Expect<Equal<RequestOptions, { signal?: AbortSignal }>>;
export type CreateChartMethod = Expect<
  Equal<
    Plotlume['createChart'],
    (input: CreateChartRequest, options?: RequestOptions) => Promise<CreateChartResponse>
  >
>;
export type GetChartMethod = Expect<
  Equal<Plotlume['getChart'], (id: string, options?: RequestOptions) => Promise<GetChartResponse>>
>;
export type GetUsageMethod = Expect<
  Equal<Plotlume['getUsage'], (options?: RequestOptions) => Promise<UsageResponse>>
>;
export type DeleteChartMethod = Expect<
  Equal<Plotlume['deleteChart'], (id: string, options?: RequestOptions) => Promise<void>>
>;
export type NamespacedCreateChartMethod = Expect<
  Equal<
    Plotlume['charts']['create'],
    (input: CreateChartRequest, options?: RequestOptions) => Promise<CreateChartResponse>
  >
>;
export type NamespacedGetChartMethod = Expect<
  Equal<
    Plotlume['charts']['get'],
    (id: string, options?: RequestOptions) => Promise<GetChartResponse>
  >
>;
export type NamespacedDeleteChartMethod = Expect<
  Equal<Plotlume['charts']['delete'], (id: string, options?: RequestOptions) => Promise<void>>
>;
export type NamespacedGetUsageMethod = Expect<
  Equal<Plotlume['usage']['get'], (options?: RequestOptions) => Promise<UsageResponse>>
>;
