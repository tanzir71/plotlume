import type { ChartSpecV1 } from '@plotlume/contracts';
import {
  RenderError,
  SVG_CONTENT_TYPE,
  V2_PUBLIC_SPEC_ROUTE,
  V2_PUBLIC_SVG_ROUTE,
  type RenderChart,
  type RenderOptions,
  type UpgradeSpecV1,
  type V2PublicSpecResponse,
} from '@plotlume/contracts/render-api';
import { Hono, type Context } from 'hono';

export interface V2PublicDependencies<E extends object> {
  /** The stored v1 spec of a public chart, or null when the id is unknown or the chart was deleted. */
  loadSpec(env: E, opaqueId: string): Promise<ChartSpecV1 | null>;
  render: RenderChart;
  upgrade: UpgradeSpecV1;
  /** Writes the API's standard error body. */
  fail(
    context: Context,
    status: 400 | 404,
    code: 'VALIDATION_ERROR' | 'NOT_FOUND',
    message: string,
  ): Response;
}

const SIZE = /^\d{1,4}$/;

/** Reads ?width, ?height, ?theme and ?chrome. Returns an error message for malformed values. */
export function parseSvgQuery(query: Record<string, string>): RenderOptions | string {
  const options: {
    width?: number;
    height?: number;
    theme?: 'light' | 'dark';
    chrome?: 'full' | 'plot';
  } = {};
  for (const name of ['width', 'height'] as const) {
    const value = query[name];
    if (value === undefined) continue;
    if (!SIZE.test(value)) return `${name} must be a whole number`;
    options[name] = Number(value);
  }
  const theme = query['theme'];
  if (theme !== undefined) {
    if (theme !== 'light' && theme !== 'dark') return 'theme must be "light" or "dark"';
    options.theme = theme;
  }
  const chrome = query['chrome'];
  if (chrome !== undefined) {
    if (chrome !== 'full' && chrome !== 'plot') return 'chrome must be "full" or "plot"';
    options.chrome = chrome;
  }
  return options;
}

/** GET spec (v2 JSON) and GET svg for public charts. Mounted by app.ts with real dependencies. */
export function createV2PublicRoutes<E extends object>(
  deps: V2PublicDependencies<E>,
): Hono<{ Bindings: E }> {
  const app = new Hono<{ Bindings: E }>();
  const privateHeaders = (context: Context): void => {
    context.header('Cache-Control', 'no-store');
    context.header('X-Robots-Tag', 'noindex');
  };

  app.get(V2_PUBLIC_SPEC_ROUTE, async (context) => {
    privateHeaders(context);
    const stored = await deps.loadSpec(context.env, context.req.param('opaqueId'));
    if (!stored) return deps.fail(context, 404, 'NOT_FOUND', 'Chart not found');
    const body: V2PublicSpecResponse = { version: '2', spec: deps.upgrade(stored) };
    return context.json(body);
  });

  app.get(V2_PUBLIC_SVG_ROUTE, async (context) => {
    privateHeaders(context);
    const options = parseSvgQuery(context.req.query());
    if (typeof options === 'string') return deps.fail(context, 400, 'VALIDATION_ERROR', options);
    const stored = await deps.loadSpec(context.env, context.req.param('opaqueId'));
    if (!stored) return deps.fail(context, 404, 'NOT_FOUND', 'Chart not found');
    try {
      const result = deps.render(deps.upgrade(stored), options);
      context.header('Content-Type', SVG_CONTENT_TYPE);
      context.header('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
      return context.body(result.svg);
    } catch (error) {
      if (error instanceof RenderError && error.code === 'invalid_options') {
        return deps.fail(context, 400, 'VALIDATION_ERROR', error.message);
      }
      throw error;
    }
  });

  return app;
}
