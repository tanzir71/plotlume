import {
  MAX_DATASET_BYTES,
  PlotlumeValidationError,
  calculateCreditCharge,
  calculateWeightedTokens,
  createChartRequestSchema,
  createChartResponseSchema,
  estimateCreditReservation,
  normalizeDataset,
  type ApiErrorCode,
  type InternalApiErrorCode,
} from '@plotlume/contracts';
import { Hono, type Context, type Next } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { z } from 'zod';

import { ApiKeyService, ClerkJwtVerifier, type SessionVerifier } from './auth';
import { BodyTooLargeError, readLimitedBody } from './body';
import {
  DeepSeekClient,
  GenerationError,
  MAX_GENERATION_INPUT_BYTES,
  generateChart,
  measureGenerationInputBytes,
  type ChatCompletionClient,
} from './generation';
import { D1Repository, type Account, type UsageWrite } from './repository';
import { processLemonWebhook, verifyLemonSignature } from './webhook';
import { renderChart, upgradeSpecV1 } from '@plotlume/render';
import { createV2PublicRoutes } from './v2-public';
// @seam:api-imports

export const CREATE_CHART_REQUEST_MAX_BYTES = 6 * MAX_DATASET_BYTES + 32 * 1_024;
export const INTERNAL_API_KEY_REQUEST_MAX_BYTES = 8 * 1_024;
export const WEBHOOK_REQUEST_MAX_BYTES = 64 * 1_024;

export interface Bindings {
  DB: D1Database;
  ENVIRONMENT: 'local' | 'preview' | 'production';
  APP_URL: string;
  ALLOWED_ORIGINS: string;
  DEEPSEEK_API_KEY: string;
  DEEPSEEK_BASE_URL?: string;
  CLERK_JWKS_URL: string;
  CLERK_ISSUER: string;
  CLERK_AUTHORIZED_PARTIES: string;
  LEMON_SIGNING_SECRET: string;
  LEMON_VARIANT_1000: string;
  LEMON_VARIANT_4000: string;
  LEMON_VARIANT_12000: string;
}

interface Variables {
  requestId: string;
  account: Account;
  clerkSub: string;
}

type AppContext = Context<{ Bindings: Bindings; Variables: Variables }>;

export interface AppDependencies {
  sessionVerifier?: SessionVerifier;
  sessionVerifierFactory?: (configuration: {
    jwksUrl: string;
    issuer: string;
    authorizedParties: string;
  }) => SessionVerifier;
  generationClient?: ChatCompletionClient;
  now?: () => number;
}

function errorResponse(
  context: AppContext,
  status: ContentfulStatusCode,
  code: ApiErrorCode | InternalApiErrorCode,
  message: string,
  details?: Array<{ path: string; message: string }>,
) {
  const publicCode = publicErrorCode(code, status);
  return context.json(
    {
      error: {
        code: publicCode,
        message,
        requestId: context.get('requestId'),
        ...(details && details.length > 0 ? { details } : {}),
      },
    },
    status,
  );
}

const internalToPublicErrorCode: Record<InternalApiErrorCode, ApiErrorCode> = {
  INVALID_REQUEST: 'validation_error',
  INVALID_DATASET: 'validation_error',
  INVALID_TRANSFORM: 'validation_error',
  VALIDATION_ERROR: 'validation_error',
  INSUFFICIENT_CREDITS: 'insufficient_credits',
  RATE_LIMITED: 'rate_limited',
  GENERATION_FAILED: 'generation_failed',
  NOT_FOUND: 'not_found',
  INTERNAL_ERROR: 'internal_error',
};

function publicErrorCode(
  code: ApiErrorCode | InternalApiErrorCode,
  status: ContentfulStatusCode,
): ApiErrorCode {
  if (status === 401) return 'authentication_error';
  if (status === 403) return 'authorization_error';
  return code in internalToPublicErrorCode
    ? internalToPublicErrorCode[code as InternalApiErrorCode]
    : (code as ApiErrorCode);
}

function bearerToken(context: AppContext): string | null {
  const authorization = context.req.header('Authorization');
  if (!authorization?.startsWith('Bearer ')) return null;
  const token = authorization.slice(7);
  return token.length > 0 ? token : null;
}

function opaqueId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function httpsApplicationOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.username !== '' ||
      url.password !== '' ||
      url.pathname !== '/' ||
      url.search !== '' ||
      url.hash !== ''
    ) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

function browserApplicationOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    const localHttp =
      url.protocol === 'http:' &&
      (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]');
    if (
      (url.protocol !== 'https:' && !localHttp) ||
      url.username !== '' ||
      url.password !== '' ||
      url.pathname !== '/' ||
      url.search !== '' ||
      url.hash !== ''
    ) {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

function allowedApplicationOrigins(value: string): ReadonlySet<string> | null {
  const entries = value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
  if (entries.length === 0) return null;
  const origins = entries.map(browserApplicationOrigin);
  if (origins.some((origin) => origin === null)) return null;
  return new Set(origins as string[]);
}

function usageFromCalls(
  mode: 'flash' | 'pro',
  calls: ReadonlyArray<{ inputTokens: number; outputTokens: number }>,
  durationMs: number,
): UsageWrite {
  return {
    mode,
    inputTokens: calls.reduce((sum, call) => sum + call.inputTokens, 0),
    outputTokens: calls.reduce((sum, call) => sum + call.outputTokens, 0),
    weightedTokens: calculateWeightedTokens(calls),
    durationMs,
  };
}

export function createApp(dependencies: AppDependencies = {}) {
  const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();
  const clock = dependencies.now ?? Date.now;
  const sessionVerifierCache = new Map<string, SessionVerifier>();

  const sessionVerifierFor = (bindings: Bindings): SessionVerifier => {
    if (dependencies.sessionVerifier) return dependencies.sessionVerifier;
    const configuration = {
      jwksUrl: bindings.CLERK_JWKS_URL,
      issuer: bindings.CLERK_ISSUER,
      authorizedParties: bindings.CLERK_AUTHORIZED_PARTIES,
    };
    const key = JSON.stringify(configuration);
    const cached = sessionVerifierCache.get(key);
    if (cached) return cached;
    const verifier = dependencies.sessionVerifierFactory
      ? dependencies.sessionVerifierFactory(configuration)
      : new ClerkJwtVerifier(
          configuration.jwksUrl,
          configuration.issuer,
          configuration.authorizedParties,
        );
    sessionVerifierCache.set(key, verifier);
    return verifier;
  };

  app.use('*', async (context, next) => {
    const requestId = crypto.randomUUID();
    context.set('requestId', requestId);
    context.header('X-Request-Id', requestId);
    await next();
  });

  app.use('*', async (context, next) => {
    const requestOrigin = context.req.header('Origin');
    if (!requestOrigin) {
      await next();
      return;
    }

    context.header('Vary', 'Origin');
    const origin = browserApplicationOrigin(requestOrigin);
    const allowlist = allowedApplicationOrigins(context.env.ALLOWED_ORIGINS);
    if (!origin || !allowlist?.has(origin)) {
      return errorResponse(context, 403, 'INVALID_REQUEST', 'Origin is not allowed');
    }

    context.header('Access-Control-Allow-Origin', origin);
    if (context.req.method === 'OPTIONS') {
      context.header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
      context.header('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      context.header('Access-Control-Max-Age', '86400');
      return context.body(null, 204);
    }
    await next();
  });

  app.get('/health', (context) =>
    context.json({
      service: 'plotlume-api',
      status: 'ok',
    }),
  );

  app.post('/webhooks/lemon-squeezy', async (context) => {
    let rawBody: string;
    try {
      rawBody = await readLimitedBody(context.req.raw, WEBHOOK_REQUEST_MAX_BYTES);
    } catch (error) {
      if (error instanceof BodyTooLargeError) {
        return errorResponse(context, 400, 'INVALID_REQUEST', error.message);
      }
      throw error;
    }
    const signature = context.req.header('X-Signature') ?? '';
    if (!(await verifyLemonSignature(rawBody, signature, context.env.LEMON_SIGNING_SECRET))) {
      return errorResponse(context, 401, 'INVALID_REQUEST', 'Invalid webhook signature');
    }
    try {
      const eventHeader = context.req.header('X-Event-Name');
      if (eventHeader) {
        const parsedHeaderPayload = JSON.parse(rawBody) as { meta?: { event_name?: unknown } };
        if (parsedHeaderPayload.meta?.event_name !== eventHeader) {
          return errorResponse(context, 400, 'INVALID_REQUEST', 'Webhook event name mismatch');
        }
      }
      const result = await processLemonWebhook(
        new D1Repository(context.env.DB, clock),
        context.env,
        rawBody,
      );
      return context.json({ received: true, duplicate: result.duplicate });
    } catch {
      return errorResponse(context, 400, 'INVALID_REQUEST', 'Invalid webhook payload');
    }
  });

  const requireSession = async (context: AppContext, next: Next) => {
    const token = bearerToken(context);
    if (!token) return errorResponse(context, 401, 'INVALID_REQUEST', 'Authentication required');
    const verifier = sessionVerifierFor(context.env);
    let verified: { sub: string };
    try {
      verified = await verifier.verify(token);
    } catch {
      return errorResponse(context, 401, 'INVALID_REQUEST', 'Authentication failed');
    }
    context.set('clerkSub', verified.sub);
    await next();
  };

  const requireApiKey = async (context: AppContext, next: Next) => {
    const token = bearerToken(context);
    if (!token) return errorResponse(context, 401, 'INVALID_REQUEST', 'Authentication required');
    const repository = new D1Repository(context.env.DB, clock);
    const account = await new ApiKeyService(repository).authenticate(token);
    if (!account) return errorResponse(context, 401, 'INVALID_REQUEST', 'Authentication failed');
    context.set('account', account);
    await next();
  };

  app.use('/internal/*', requireSession);
  app.post('/internal/bootstrap', async (context) => {
    const account = await new D1Repository(context.env.DB, clock).bootstrapAccount(
      context.get('clerkSub'),
    );
    return context.json(account);
  });

  async function internalAccount(context: AppContext): Promise<Account | null> {
    return new D1Repository(context.env.DB, clock).getAccountByClerkUserId(context.get('clerkSub'));
  }

  app.get('/internal/api-keys', async (context) => {
    const account = await internalAccount(context);
    if (!account) return errorResponse(context, 404, 'NOT_FOUND', 'Account not found');
    const keys = await new ApiKeyService(new D1Repository(context.env.DB, clock)).list(account.id);
    return context.json({ keys });
  });

  app.post('/internal/api-keys', async (context) => {
    let body: unknown;
    try {
      const rawBody = await readLimitedBody(context.req.raw, INTERNAL_API_KEY_REQUEST_MAX_BYTES);
      body = JSON.parse(rawBody) as unknown;
    } catch (error) {
      if (error instanceof BodyTooLargeError) {
        return errorResponse(context, 400, 'INVALID_REQUEST', error.message);
      }
      return errorResponse(context, 400, 'INVALID_REQUEST', 'Invalid JSON body');
    }
    const parsed = z.strictObject({ label: z.string().trim().min(1).max(80) }).safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        context,
        400,
        'INVALID_REQUEST',
        'Invalid API key request',
        parsed.error.issues.map((issue) => ({
          path: issue.path.join('.') || '$',
          message: issue.message,
        })),
      );
    }
    const account = await internalAccount(context);
    if (!account) return errorResponse(context, 404, 'NOT_FOUND', 'Account not found');
    const created = await new ApiKeyService(new D1Repository(context.env.DB, clock)).create(
      account.id,
      parsed.data.label,
    );
    return context.json(created, 201);
  });

  app.delete('/internal/api-keys/:id', async (context) => {
    const account = await internalAccount(context);
    if (!account) return errorResponse(context, 404, 'NOT_FOUND', 'Account not found');
    const revoked = await new ApiKeyService(new D1Repository(context.env.DB, clock)).revoke(
      account.id,
      context.req.param('id'),
    );
    return revoked
      ? context.body(null, 204)
      : errorResponse(context, 404, 'NOT_FOUND', 'API key not found');
  });

  app.use('/v1/charts', requireApiKey);
  app.use('/v1/charts/*', requireApiKey);
  app.use('/v1/usage', requireApiKey);

  app.post('/v1/charts', async (context) => {
    let rawBody: string;
    try {
      rawBody = await readLimitedBody(context.req.raw, CREATE_CHART_REQUEST_MAX_BYTES);
    } catch (error) {
      if (error instanceof BodyTooLargeError) {
        return errorResponse(context, 400, 'INVALID_REQUEST', error.message);
      }
      throw error;
    }
    let body: unknown;
    try {
      body = JSON.parse(rawBody) as unknown;
    } catch {
      return errorResponse(context, 400, 'INVALID_REQUEST', 'Invalid JSON body');
    }
    const parsed = createChartRequestSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(
        context,
        400,
        'INVALID_REQUEST',
        'Invalid chart request',
        parsed.error.issues.map((issue) => ({
          path: issue.path.join('.') || '$',
          message: issue.message,
        })),
      );
    }
    let dataset;
    try {
      dataset = normalizeDataset(parsed.data.data);
    } catch (error) {
      if (error instanceof PlotlumeValidationError) {
        return errorResponse(context, 400, error.code, error.message, [...error.details]);
      }
      return errorResponse(context, 400, 'INVALID_DATASET', 'Invalid dataset');
    }
    const generationInputBytes = measureGenerationInputBytes(parsed.data.prompt, dataset.rows);
    if (generationInputBytes > MAX_GENERATION_INPUT_BYTES) {
      return errorResponse(
        context,
        400,
        'VALIDATION_ERROR',
        'Generation input exceeds the safe context limit',
      );
    }
    const appOrigin = httpsApplicationOrigin(context.env.APP_URL);
    if (!appOrigin) {
      return errorResponse(context, 500, 'INTERNAL_ERROR', 'Invalid application configuration');
    }
    const id = crypto.randomUUID();
    const embedId = opaqueId();
    const embedUrl = `${appOrigin}/e/${embedId}`;
    const repository = new D1Repository(context.env.DB, clock);
    const account = context.get('account');
    const now = clock();
    const rate = await repository.consumeGenerationRateLimit(account.id, Math.floor(now / 60_000));
    if (!rate.allowed) {
      context.header('Retry-After', String(Math.max(1, 60 - Math.floor((now % 60_000) / 1_000))));
      return errorResponse(context, 429, 'RATE_LIMITED', 'Generation rate limit exceeded');
    }
    const reservationAmount = estimateCreditReservation(parsed.data.mode, generationInputBytes);
    const requestId = context.get('requestId');
    const reservation = await repository.reserveCredits(account.id, requestId, reservationAmount);
    if (!reservation) {
      return errorResponse(context, 402, 'INSUFFICIENT_CREDITS', 'Insufficient credits');
    }
    const startedAt = clock();
    const emptyUsage: UsageWrite = {
      mode: parsed.data.mode,
      inputTokens: 0,
      outputTokens: 0,
      weightedTokens: 0,
      durationMs: 0,
    };
    let generated: Awaited<ReturnType<typeof generateChart>>;
    let usage: UsageWrite;
    let actualCredits: number;
    let responseTemplate: z.infer<typeof createChartResponseSchema>;
    try {
      const client =
        dependencies.generationClient ??
        new DeepSeekClient(
          context.env.DEEPSEEK_API_KEY,
          context.env.DEEPSEEK_BASE_URL ?? 'https://api.deepseek.com',
        );
      generated = await generateChart(client, {
        mode: parsed.data.mode,
        prompt: parsed.data.prompt,
        rows: dataset.rows,
        theme: parsed.data.theme,
      });
      usage = usageFromCalls(parsed.data.mode, generated.usage, Math.max(0, clock() - startedAt));
      actualCredits = calculateCreditCharge(parsed.data.mode, generated.usage);
      responseTemplate = createChartResponseSchema.parse({
        id,
        status: 'ready',
        chart: generated.chart,
        card: generated.card,
        embed_url: embedUrl,
        credits: { charged: actualCredits, balance: 0 },
      });
    } catch (error) {
      const durationMs = Math.max(0, clock() - startedAt);
      let failedUsage = { ...emptyUsage, durationMs };
      if (error instanceof GenerationError) {
        try {
          failedUsage = usageFromCalls(parsed.data.mode, error.usage, durationMs);
        } catch {
          // Untrusted or overflowing token usage is persisted only as sanitized zero usage.
        }
      }
      await repository.releaseGeneration(account.id, requestId, failedUsage, 'GENERATION_FAILED');
      return errorResponse(
        context,
        502,
        'GENERATION_FAILED',
        error instanceof GenerationError ? error.message : 'Chart generation failed',
      );
    }
    let completion: Awaited<ReturnType<D1Repository['completeGeneration']>>;
    try {
      completion = await repository.completeGeneration({
        reservationRequestId: requestId,
        accountId: account.id,
        actualCredits,
        chart: {
          id,
          opaqueId: embedId,
          spec: generated.chart,
          card: generated.card,
          theme: parsed.data.theme ?? null,
        },
        usage,
      });
    } catch {
      await repository.releaseGeneration(account.id, requestId, usage, 'GENERATION_FAILED');
      return errorResponse(context, 502, 'GENERATION_FAILED', 'Chart generation failed');
    }
    return context.json(
      {
        ...responseTemplate,
        credits: { charged: actualCredits, balance: completion.balance },
      },
      201,
    );
  });

  app.get('/v1/charts/:id', async (context) => {
    const account = context.get('account');
    const chart = await new D1Repository(context.env.DB, clock).getChartForAccount(
      context.req.param('id'),
      account.id,
    );
    if (!chart) return errorResponse(context, 404, 'NOT_FOUND', 'Chart not found');
    return context.json({
      id: chart.id,
      chart: chart.spec,
      card: chart.card,
      theme: chart.theme,
      embed_url: `${context.env.APP_URL.replace(/\/$/, '')}/e/${chart.opaqueId}`,
      created_at: chart.createdAt,
    });
  });

  app.delete('/v1/charts/:id', async (context) => {
    const deleted = await new D1Repository(context.env.DB, clock).deleteChart(
      context.req.param('id'),
      context.get('account').id,
    );
    return deleted
      ? context.body(null, 204)
      : errorResponse(context, 404, 'NOT_FOUND', 'Chart not found');
  });

  app.get('/v1/usage', async (context) => {
    const usage = await new D1Repository(context.env.DB, clock).getUsage(context.get('account').id);
    if (!usage) return errorResponse(context, 404, 'NOT_FOUND', 'Account not found');
    return context.json(usage);
  });

  const privatePublicHeaders = (context: AppContext) => {
    context.header('Cache-Control', 'no-store');
    context.header('X-Robots-Tag', 'noindex');
  };

  app.get('/v1/public/charts/:opaqueId', async (context) => {
    privatePublicHeaders(context);
    const chart = await new D1Repository(context.env.DB, clock).getPublicChart(
      context.req.param('opaqueId'),
    );
    if (!chart) return errorResponse(context, 404, 'NOT_FOUND', 'Chart not found');
    return context.json({ chart: chart.spec, card: chart.card, theme: chart.theme });
  });

  app.get('/e/:opaqueId', async (context) => {
    privatePublicHeaders(context);
    const embedId = context.req.param('opaqueId');
    const chart = await new D1Repository(context.env.DB, clock).getPublicChart(embedId);
    if (!chart) return errorResponse(context, 404, 'NOT_FOUND', 'Chart not found');
    return context.redirect(`${context.env.APP_URL.replace(/\/$/, '')}/e/${embedId}`, 302);
  });

  app.route(
    '/',
    createV2PublicRoutes<Bindings>({
      loadSpec: async (env, opaqueId) =>
        (await new D1Repository(env.DB, clock).getPublicChart(opaqueId))?.spec ?? null,
      render: renderChart,
      upgrade: upgradeSpecV1,
      fail: (context, status, code, message) =>
        errorResponse(context as AppContext, status, code, message),
    }),
  );
  // @seam:api-routes

  app.notFound((context) => errorResponse(context, 404, 'NOT_FOUND', 'Route not found'));

  app.onError((error, context) => {
    return errorResponse(context, 500, 'INTERNAL_ERROR', 'Internal server error');
  });

  return app;
}

export const app = createApp();
