import {
  EMBED_EVENTS,
  RenderError,
  type EmbedErrorDetail,
  type EmbedRenderDetail,
  type RenderOptions,
} from '@plotlume/contracts/render-api';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { definePlotlumeChart } from './element.js';

const calls: { spec: unknown; options: RenderOptions | undefined }[] = [];
definePlotlumeChart((spec, options) => {
  calls.push({ spec, options });
  if ((spec as { bad?: boolean }).bad)
    throw new RenderError('invalid_spec', 'Chart spec is not a valid v2 spec');
  return {
    svg: '<svg xmlns="http://www.w3.org/2000/svg"><title>ok</title></svg>',
    width: options?.width ?? 640,
    height: options?.height ?? 400,
    type: 'line',
  };
}, 'test-chart');

function mount(html: string): HTMLElement {
  document.body.innerHTML = html;
  return document.body.querySelector('test-chart')!;
}

function nextEvent<T>(element: HTMLElement, name: string): Promise<T> {
  return new Promise((resolve) =>
    element.addEventListener(name, (event) => resolve((event as CustomEvent<T>).detail), {
      once: true,
    }),
  );
}

afterEach(() => {
  calls.length = 0;
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

describe('<plotlume-chart> element', () => {
  it('renders the spec attribute into its shadow root with default options', () => {
    const element = mount(`<test-chart spec='{"title":"A"}'></test-chart>`);
    expect(element.shadowRoot?.innerHTML).toContain('<title>ok</title>');
    expect(calls[0]?.spec).toEqual({ title: 'A' });
    expect(calls[0]?.options).toMatchObject({
      width: 640,
      height: 400,
      theme: 'light',
      chrome: 'full',
    });
  });

  it('reads inline JSON from a child script and passes size, theme and chrome attributes', () => {
    mount(
      '<test-chart width="800" height="300" theme="dark" chrome="plot"><script type="application/json">{"title":"B"}</script></test-chart>',
    );
    expect(calls[0]?.spec).toEqual({ title: 'B' });
    expect(calls[0]?.options).toMatchObject({
      width: 800,
      height: 300,
      theme: 'dark',
      chrome: 'plot',
    });
  });

  it('fetches src and unwraps a v2 API response, then fires the render event', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ version: '2', spec: { title: 'C' } })));
    vi.stubGlobal('fetch', fetchMock);
    document.body.innerHTML = '';
    const element = document.createElement('test-chart');
    element.setAttribute('src', 'https://api.example.test/v2/public/charts/abc/spec');
    const rendered = nextEvent<EmbedRenderDetail>(element, EMBED_EVENTS.render);
    document.body.append(element);
    expect(await rendered).toEqual({ type: 'line', width: 640, height: 400 });
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/v2/public/charts/abc/spec');
    expect(calls[0]?.spec).toEqual({ title: 'C' });
  });

  it('reports invalid JSON, a missing spec, failed fetches and render errors', async () => {
    const errorOf = async (html: string): Promise<EmbedErrorDetail> => {
      document.body.innerHTML = '';
      const template = document.createElement('template');
      template.innerHTML = html;
      const element = template.content.firstElementChild as HTMLElement;
      const failed = nextEvent<EmbedErrorDetail>(element, EMBED_EVENTS.error);
      document.body.append(element);
      return failed;
    };
    expect((await errorOf(`<test-chart spec="{oops"></test-chart>`)).code).toBe('invalid_json');
    expect((await errorOf('<test-chart></test-chart>')).code).toBe('no_spec');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('nope', { status: 404 })));
    expect(await errorOf('<test-chart src="/missing.json"></test-chart>')).toEqual({
      code: 'fetch_failed',
      message: 'Fetching /missing.json returned 404.',
    });
    const render = await errorOf(`<test-chart spec='{"bad":true}'></test-chart>`);
    expect(render.code).toBe('invalid_spec');
    expect(document.body.querySelector('test-chart')?.shadowRoot?.innerHTML).toContain(
      'role="alert"',
    );
  });

  it('re-renders when an option attribute changes and registers only once', () => {
    const element = mount(`<test-chart spec='{"title":"D"}'></test-chart>`);
    element.setAttribute('height', '250');
    expect(calls).toHaveLength(2);
    expect(calls[1]?.options?.height).toBe(250);
    expect(() =>
      definePlotlumeChart(() => {
        throw new Error('unused');
      }, 'test-chart'),
    ).not.toThrow();
  });
});
