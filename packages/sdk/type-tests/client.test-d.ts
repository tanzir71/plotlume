import type { PlotlumeClientOptions } from '@plotlume/sdk/client';

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends <Value>() => Value extends Right ? 1 : 2
    ? true
    : false;
type Expect<Value extends true> = Value;

export type PlotlumeClientOptionsIsPublic = Expect<
  Equal<PlotlumeClientOptions, { apiBaseUrl: string }>
>;
