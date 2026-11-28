import type { ChartSpecV1 } from '@plotlume/contracts';
import { RenderError, SVG_CONTENT_TYPE, type RenderOptions } from '@plotlume/contracts/render-api';
import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import { describe, expect, it } from 'vitest';

import { createV2PublicRoutes, parseSvgQuery } from './v2-public';

const stored: ChartSpecV1 = {
  version: '1',
  type: 'pie',
  title: 'Share',
  description: 'Share by device',
  data: [{ device: 'Mobile', share: 61 }],
  categoryKey: 'device',
  valueKey: 'share',
};
const upgraded = { version: '2', type: 'pie', title: 'Share' } as unknown as ChartSpecV2;

function routes() {
  const renders: RenderOptions[] = [];
  const app = createV2PublicRoutes<{ tag: string }>({
    loadSpec: async (env, opaqueId) => (env.tag === 'test' && opaqueId === 'known' ? stored : null),
    upgrade: () => upgraded,
    render: (spec, options = {}) => {
      if (options.width === 9999)
        throw new RenderError('invalid_options', 'width must be an integer from 120 to 2400');
      renders.push(options);
      return {
        svg: `<svg>${(spec as { title: string }).title}</svg>`,
        width: 640,
        height: 400,
        type: 'pie',
      };
    },
    fail: (context, status, code, message) => context.json({ error: { code, message } }, status),
  });
  const get = (path: string) => app.request(path, undefined, { tag: 'test' });
  return { get, renders };
}

describe('v2 public routes', () => {
  it('returns the upgraded spec with private headers', async () => {
    const response = await routes().get('/v2/public/charts/known/spec');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ version: '2', spec: upgraded });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('x-robots-tag')).toBe('noindex');
  });

  it('renders svg with options from the query string', async () => {
    const { get, renders } = routes();
    const response = await get('/v2/public/charts/known/svg?theme=dark&width=800&chrome=plot');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe(SVG_CONTENT_TYPE);
    expect(response.headers.get('content-security-policy')).toBe(
      "default-src 'none'; style-src 'unsafe-inline'",
    );
    expect(await response.text()).toBe('<svg>Share</svg>');
    expect(renders).toEqual([{ theme: 'dark', width: 800, chrome: 'plot' }]);
  });

  it('answers 404 for unknown charts and 400 for bad options', async () => {
    const { get } = routes();
    expect((await get('/v2/public/charts/missing/spec')).status).toBe(404);
    expect((await get('/v2/public/charts/missing/svg')).status).toBe(404);
    const bad = await get('/v2/public/charts/known/svg?theme=blue');
    expect(bad.status).toBe(400);
    expect(await bad.json()).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'theme must be "light" or "dark"' },
    });
    expect((await get('/v2/public/charts/known/svg?width=9999')).status).toBe(400);
  });

  it('parses query options strictly', () => {
    expect(parseSvgQuery({ height: '300' })).toEqual({ height: 300 });
    expect(parseSvgQuery({ width: '12.5' })).toBe('width must be a whole number');
    expect(parseSvgQuery({ chrome: 'none' })).toBe('chrome must be "full" or "plot"');
  });
});
