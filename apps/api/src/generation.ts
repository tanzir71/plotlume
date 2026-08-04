import {
  CREDIT_RESERVATION_POLICY,
  axisOptionsSchema,
  chartSpecV1Schema,
  chartTypeSchema,
  executeTransformPlan,
  formatOptionsSchema,
  generatedCardSchema,
  legendOptionsSchema,
  transformPlanSchema,
  type ChartSpecV1,
  type GeneratedCard,
  type Mode,
  type ScalarRow,
  type SuccessfulCallTokenUsage,
  type ThemeTokens,
} from '@plotlume/contracts';
import { z } from 'zod';

const planSeriesSchema = z.strictObject({
  key: z.string().trim().min(1).max(64),
  label: z.string().trim().min(1).max(120),
  color: z.string().optional(),
  stackId: z.string().trim().min(1).max(64).optional(),
});

const generationPlanSchema = z.strictObject({
  transform: transformPlanSchema,
  chart: z.strictObject({
    version: z.literal('1'),
    type: chartTypeSchema,
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().min(1).max(500),
    xKey: z.string().trim().min(1).max(64).optional(),
    categoryKey: z.string().trim().min(1).max(64).optional(),
    valueKey: z.string().trim().min(1).max(64).optional(),
    series: z.array(planSeriesSchema).min(1).max(50).optional(),
    axis: axisOptionsSchema.optional(),
    legend: legendOptionsSchema.optional(),
    format: formatOptionsSchema.optional(),
  }),
});

export interface ChatCompletionRequest {
  model: 'deepseek-v4-flash' | 'deepseek-v4-pro';
  messages: Array<{ role: 'system' | 'user'; content: string }>;
  responseFormat: { type: 'json_object' };
  thinking: { type: 'enabled' | 'disabled' };
  reasoningEffort?: 'high';
  timeoutMs: 45_000 | 120_000;
  maxTokens: number;
}

export interface ChatCompletionResult {
  content: string;
  inputTokens: number;
  outputTokens: number;
}

export interface ChatCompletionClient {
  complete(request: ChatCompletionRequest): Promise<ChatCompletionResult>;
}

export class GenerationError extends Error {
  constructor(
    message = 'Chart generation failed',
    readonly usage: readonly SuccessfulCallTokenUsage[] = [],
  ) {
    super(message);
    this.name = 'GenerationError';
  }
}

function modelRequest(
  mode: Mode,
  content: string,
  system: string,
  maxTokens: number,
): ChatCompletionRequest {
  return {
    model: mode === 'flash' ? 'deepseek-v4-flash' : 'deepseek-v4-pro',
    messages: [
      { role: 'system', content: system },
      { role: 'user', content },
    ],
    responseFormat: { type: 'json_object' },
    thinking: { type: mode === 'flash' ? 'disabled' : 'enabled' },
    ...(mode === 'pro' ? { reasoningEffort: 'high' as const } : {}),
    timeoutMs: mode === 'flash' ? 45_000 : 120_000,
    maxTokens,
  };
}

function parseJson(content: string): unknown {
  if (content.trim().length === 0) throw new GenerationError();
  try {
    return JSON.parse(content) as unknown;
  } catch {
    throw new GenerationError();
  }
}

export async function generateChart(
  client: ChatCompletionClient,
  input: {
    mode: Mode;
    prompt: string;
    rows: ScalarRow[];
    theme: ThemeTokens | undefined;
  },
): Promise<{
  chart: ChartSpecV1;
  card: GeneratedCard;
  usage: SuccessfulCallTokenUsage[];
}> {
  const usage: SuccessfulCallTokenUsage[] = [];
  let repairUsed = false;
  const failure = () => new GenerationError('Chart generation failed', [...usage]);

  const callAndParse = async <T>(
    request: ChatCompletionRequest,
    schema: z.ZodType<T>,
    schemaDescription: string,
  ): Promise<T> => {
    let result: ChatCompletionResult;
    try {
      result = await client.complete(request);
    } catch {
      throw failure();
    }
    usage.push({ inputTokens: result.inputTokens, outputTokens: result.outputTokens });
    let parsed: z.ZodSafeParseResult<T> | null = null;
    try {
      parsed = schema.safeParse(parseJson(result.content));
    } catch {
      // Empty and malformed JSON share the one bounded repair attempt.
    }
    if (parsed?.success) return parsed.data;
    if (repairUsed) throw failure();
    repairUsed = true;
    const repair = modelRequest(
      input.mode,
      `Repair this invalid response into strict JSON. Return JSON only.\nSchema: ${schemaDescription}\nInvalid response: ${result.content.slice(0, 16_384)}`,
      'You repair one JSON response. Never add code, functions, or unknown fields.',
      CREDIT_RESERVATION_POLICY.calls[2]!.outputTokens,
    );
    let repaired: ChatCompletionResult;
    try {
      repaired = await client.complete(repair);
    } catch {
      throw failure();
    }
    usage.push({ inputTokens: repaired.inputTokens, outputTokens: repaired.outputTokens });
    let repairedParsed: z.ZodSafeParseResult<T> | null = null;
    try {
      repairedParsed = schema.safeParse(parseJson(repaired.content));
    } catch {
      throw failure();
    }
    if (!repairedParsed.success) throw failure();
    return repairedParsed.data;
  };

  const planPrompt = [
    'Return a strict JSON generation plan.',
    'Allowed transform keys: filters,dateBucket,groupBy,aggregates,derived,sort,limit.',
    'Allowed chart keys: version,type,title,description,xKey,categoryKey,valueKey,series,axis,legend,format.',
    'Allowed chart types: kpi,table,line,area,bar,stacked-bar,pie,donut,scatter.',
    'Never return code, expressions, raw Recharts props, callbacks, or extra fields.',
    `User request: ${input.prompt}`,
    `Normalized rows: ${JSON.stringify(input.rows)}`,
  ].join('\n');
  const plan = await callAndParse(
    modelRequest(
      input.mode,
      planPrompt,
      'You are a declarative chart planner. JSON is mandatory and must match the supplied allowlist.',
      CREDIT_RESERVATION_POLICY.calls[0]!.outputTokens,
    ),
    generationPlanSchema,
    '{transform: TransformPlan, chart: declarative ChartSpec fields without data}',
  );

  let transformed: ScalarRow[];
  try {
    transformed = executeTransformPlan(input.rows, plan.transform);
  } catch {
    throw failure();
  }
  const chartResult = chartSpecV1Schema.safeParse({
    ...plan.chart,
    data: transformed,
    ...(input.theme === undefined ? {} : { theme: input.theme }),
  });
  if (!chartResult.success) throw failure();
  const { data: _data, ...chartContext } = chartResult.data;
  const cardPrompt = [
    'Return strict JSON with title, summary, and 1 to 5 findings grounded in the rows.',
    `Validated chart context: ${JSON.stringify(chartContext)}`,
    `Transformed rows: ${JSON.stringify(transformed)}`,
  ].join('\n');
  const card = await callAndParse(
    modelRequest(
      input.mode,
      cardPrompt,
      'You write a concise grounded chart card. Return JSON only and no unknown fields.',
      CREDIT_RESERVATION_POLICY.calls[1]!.outputTokens,
    ),
    generatedCardSchema,
    '{title: string, summary: string, findings: string[1..5]}',
  );
  return { chart: chartResult.data, card, usage };
}

export class DeepSeekClient implements ChatCompletionClient {
  constructor(
    private readonly apiKey: string,
    private readonly baseUrl = 'https://api.deepseek.com',
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async complete(request: ChatCompletionRequest): Promise<ChatCompletionResult> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), request.timeoutMs);
    try {
      const response = await this.fetcher(`${this.baseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: request.model,
          messages: request.messages,
          response_format: request.responseFormat,
          thinking: request.thinking,
          ...(request.reasoningEffort ? { reasoning_effort: request.reasoningEffort } : {}),
          max_tokens: request.maxTokens,
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new GenerationError();
      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const usage = payload.usage;
      if (
        !usage ||
        !Number.isSafeInteger(usage.prompt_tokens) ||
        usage.prompt_tokens! < 0 ||
        !Number.isSafeInteger(usage.completion_tokens) ||
        usage.completion_tokens! < 0
      ) {
        throw new GenerationError();
      }
      return {
        content: payload.choices?.[0]?.message?.content ?? '',
        inputTokens: usage.prompt_tokens!,
        outputTokens: usage.completion_tokens!,
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}
