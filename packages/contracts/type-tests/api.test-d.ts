import type { CreateChartRequest, ParsedCreateChartRequest } from '@plotlume/contracts/api';

const wireRequestWithoutMode: CreateChartRequest = {
  prompt: 'Show revenue',
  data: { format: 'json', rows: [{ revenue: 10 }] },
};

const wireRequestWithMode: CreateChartRequest = {
  ...wireRequestWithoutMode,
  mode: 'pro',
};

const parsedRequest: ParsedCreateChartRequest = {
  ...wireRequestWithoutMode,
  mode: 'flash',
};

// @ts-expect-error parsed requests always contain the defaulted mode
const parsedRequestWithoutMode: ParsedCreateChartRequest = wireRequestWithoutMode;

void wireRequestWithMode;
void parsedRequest;
void parsedRequestWithoutMode;
