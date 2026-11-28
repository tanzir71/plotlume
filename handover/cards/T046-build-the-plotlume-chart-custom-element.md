# T046: Build the plotlume-chart custom element

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T046 (build), phase 6 |
| Depends on | C5 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R8 |

**Create:** `packages/embed/src/element.ts`, `packages/embed/src/element.test.ts`

**Modify:** none

**Read only:** `packages/embed/src/index.ts`, `packages/embed/vitest.config.ts`

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T046`):

1. `pnpm --filter @plotlume/embed test src/element.test.ts` -> exit 0, output contains `Tests  5 passed (5)`
2. `pnpm --filter @plotlume/embed typecheck` -> exit 0
3. `pnpm exec prettier --check packages/embed/src/element.ts packages/embed/src/element.test.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

`createPlotlumeChartElement(render)` returns the `<plotlume-chart>` class and `definePlotlumeChart(render, name)` registers it once. The element reads its spec from the `spec` attribute, a child JSON script or `src`, renders into its shadow root and fires `plotlume:render` or `plotlume:error`.

## Context

Module embed-element (`packages/embed/src/element.ts`). The element takes the render function as a parameter (port), so this card tests it with a fake renderer in jsdom. Seam S002 wires the real `renderChart` from `@plotlume/render` in `packages/embed/src/index.ts`.

## Contracts (do not modify)

```ts
// packages/contracts/src/render-api.ts
export const DEFAULT_WIDTH = 640;

export const DEFAULT_HEIGHT = 400;

export const MIN_SIZE = 120;

export const MAX_SIZE = 2400;

export interface RenderOptions {
  /** Pixel width of the SVG. Integer, MIN_SIZE..MAX_SIZE. Default DEFAULT_WIDTH. */
  readonly width?: number;
  /** Pixel height of the SVG. Integer, MIN_SIZE..MAX_SIZE. Default DEFAULT_HEIGHT. */
  readonly height?: number;
  /** Color mode. Default: `spec.theme.mode`, then 'light'. */
  readonly theme?: ThemeMode;
  /** 'full' draws title, description and source inside the SVG; 'plot' draws only the chart. Default 'full'. */
  readonly chrome?: ChromeMode;
  /** Prefix for element ids inside the SVG, so several charts can share one page. Default 'pl'. */
  readonly idPrefix?: string;
}

export interface RenderResult {
  readonly svg: string;
  readonly width: number;
  readonly height: number;
  readonly type: ChartTypeV2;
}

/** Signature of `renderChart` in `@plotlume/render`. Validates `spec` with `chartSpecV2Schema`. */
export type RenderChart = (spec: unknown, options?: RenderOptions) => RenderResult;

export class RenderError extends Error {
  readonly code: RenderErrorCode;
  readonly issues: readonly string[];

  constructor(code: RenderErrorCode, message: string, issues: readonly string[] = []) {
    super(message);
    this.name = 'RenderError';
    this.code = code;
    this.issues = issues;
  }
}

export const EMBED_ELEMENT_NAME = 'plotlume-chart';

/** Observed attributes, in this order. */
export const EMBED_ATTRIBUTES = ['src', 'spec', 'theme', 'width', 'height', 'chrome'] as const;

export const EMBED_EVENTS = { render: 'plotlume:render', error: 'plotlume:error' } as const;

export const EMBED_ERROR_CODES = [
  'fetch_failed',
  'invalid_json',
  'no_spec',
  ...RENDER_ERROR_CODES,
] as const;

export interface EmbedRenderDetail {
  readonly type: ChartTypeV2;
  readonly width: number;
  readonly height: number;
}

export interface EmbedErrorDetail {
  readonly code: EmbedErrorCode;
  readonly message: string;
}

/** `definePlotlumeChart` in @plotlume/embed: registers the element once; no-op without customElements. */
export type DefinePlotlumeChart = (render: RenderChart, name?: string) => void;
```

## Current state

`packages/embed/src/index.ts` is the planner scaffold (it only re-exports two constants). `element.ts` does not exist yet.

## Steps

1. Create `packages/embed/src/element.ts` with exactly this content:

```ts
import {
  DEFAULT_HEIGHT,
  DEFAULT_WIDTH,
  EMBED_ATTRIBUTES,
  EMBED_ELEMENT_NAME,
  EMBED_EVENTS,
  MAX_SIZE,
  MIN_SIZE,
  RenderError,
  type DefinePlotlumeChart,
  type EmbedErrorCode,
  type EmbedErrorDetail,
  type EmbedRenderDetail,
  type RenderChart,
  type RenderOptions,
} from '@plotlume/contracts/render-api';

const STYLE =
  '<style>:host{display:block}svg{display:block;width:100%;height:auto}p{margin:0;font:13px system-ui,sans-serif}</style>';

function escapeText(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function sizeAttribute(value: string | null): number | undefined {
  if (value === null) return undefined;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? Math.min(MAX_SIZE, Math.max(MIN_SIZE, parsed)) : undefined;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new EmbedFailure('invalid_json', 'The chart spec is not valid JSON.');
  }
}

class EmbedFailure extends Error {
  readonly code: EmbedErrorCode;
  constructor(code: EmbedErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

/**
 * Builds the <plotlume-chart> class around a render function. The spec comes from, in order:
 * the `spec` attribute (JSON), a child <script type="application/json">, or the `src` URL
 * (a v2 spec or a `{ version: '2', spec }` API response).
 */
export function createPlotlumeChartElement(render: RenderChart): CustomElementConstructor {
  return class PlotlumeChartElement extends HTMLElement {
    static get observedAttributes(): readonly string[] {
      return EMBED_ATTRIBUTES;
    }

    readonly #root: ShadowRoot;
    #spec: unknown = null;
    #generation = 0;
    #measured = 0;
    #observer: ResizeObserver | null = null;
    #connected = false;

    constructor() {
      super();
      this.#root = this.attachShadow({ mode: 'open' });
    }

    connectedCallback(): void {
      if (typeof ResizeObserver !== 'undefined' && this.#observer === null) {
        this.#observer = new ResizeObserver(() => {
          const width = Math.round(this.clientWidth);
          if (width > 0 && width !== this.#measured && this.getAttribute('width') === null) {
            this.#measured = width;
            this.#render();
          }
        });
        this.#observer.observe(this);
      }
      this.#connected = true;
      this.#load();
    }

    disconnectedCallback(): void {
      this.#connected = false;
      this.#observer?.disconnect();
      this.#observer = null;
    }

    attributeChangedCallback(name: string, previous: string | null, next: string | null): void {
      if (previous === next || !this.#connected) return;
      if (name === 'src' || name === 'spec') this.#load();
      else this.#render();
    }

    #load(): void {
      const generation = ++this.#generation;
      let local: unknown;
      try {
        local = this.#readLocal();
      } catch (error) {
        if (error instanceof EmbedFailure) this.#fail(error.code, error.message);
        return;
      }
      if (local !== undefined) {
        this.#spec = local;
        this.#render();
        return;
      }
      void this.#fetchSpec(generation);
    }

    /** Spec from the `spec` attribute or a child JSON script; undefined when neither is present. */
    #readLocal(): unknown {
      const inline = this.getAttribute('spec');
      if (inline !== null) return parseJson(inline);
      const script = this.querySelector('script[type="application/json"]');
      if (script?.textContent) return parseJson(script.textContent);
      return undefined;
    }

    async #fetchSpec(generation: number): Promise<void> {
      const src = this.getAttribute('src');
      try {
        if (src === null || src === '')
          throw new EmbedFailure('no_spec', 'Add a spec attribute, a JSON script or a src URL.');
        let response: Response;
        try {
          response = await fetch(src);
        } catch {
          throw new EmbedFailure('fetch_failed', `Could not fetch ${src}.`);
        }
        if (!response.ok)
          throw new EmbedFailure('fetch_failed', `Fetching ${src} returned ${response.status}.`);
        const body = parseJson(await response.text());
        if (generation !== this.#generation) return;
        const wrapped =
          body !== null &&
          typeof body === 'object' &&
          (body as { version?: unknown }).version === '2' &&
          'spec' in body;
        this.#spec = wrapped ? (body as { spec: unknown }).spec : body;
        this.#render();
      } catch (error) {
        if (generation !== this.#generation) return;
        if (error instanceof EmbedFailure) this.#fail(error.code, error.message);
        else this.#fail('fetch_failed', 'The chart could not be loaded.');
      }
    }

    #options(): RenderOptions {
      const theme = this.getAttribute('theme');
      const dark =
        theme === 'dark' ||
        (theme === 'auto' &&
          typeof matchMedia === 'function' &&
          matchMedia('(prefers-color-scheme: dark)').matches);
      const measured = this.#measured >= MIN_SIZE ? Math.min(MAX_SIZE, this.#measured) : undefined;
      return {
        width: sizeAttribute(this.getAttribute('width')) ?? measured ?? DEFAULT_WIDTH,
        height: sizeAttribute(this.getAttribute('height')) ?? DEFAULT_HEIGHT,
        theme: dark ? 'dark' : 'light',
        chrome: this.getAttribute('chrome') === 'plot' ? 'plot' : 'full',
        idPrefix: `pl${this.#generation}`,
      };
    }

    #render(): void {
      if (this.#spec === null) return;
      try {
        const result = render(this.#spec, this.#options());
        this.#root.innerHTML = STYLE + result.svg;
        const detail: EmbedRenderDetail = {
          type: result.type,
          width: result.width,
          height: result.height,
        };
        this.dispatchEvent(
          new CustomEvent(EMBED_EVENTS.render, { detail, bubbles: true, composed: true }),
        );
      } catch (error) {
        if (error instanceof RenderError) this.#fail(error.code, error.message);
        else this.#fail('invalid_spec', 'The chart could not be rendered.');
      }
    }

    #fail(code: EmbedErrorCode, message: string): void {
      this.#root.innerHTML = `${STYLE}<p role="alert" part="error">${escapeText(message)}</p>`;
      const detail: EmbedErrorDetail = { code, message };
      this.dispatchEvent(
        new CustomEvent(EMBED_EVENTS.error, { detail, bubbles: true, composed: true }),
      );
    }
  };
}

/** Registers the element once under `name`; does nothing without customElements or when already defined. */
export const definePlotlumeChart: DefinePlotlumeChart = (render, name = EMBED_ELEMENT_NAME) => {
  if (typeof customElements === 'undefined' || customElements.get(name) !== undefined) return;
  customElements.define(name, createPlotlumeChartElement(render));
};
```

2. Create `packages/embed/src/element.test.ts` with exactly this content:

```ts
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
```

3. Run `pnpm exec prettier --write packages/embed/src/element.ts`.

4. Run `pnpm exec prettier --write packages/embed/src/element.test.ts`.

5. Run the gate (see Verify).

## Acceptance criteria

- WHEN the element is used as in "renders the spec attribute into its shadow root with default options" THE SYSTEM SHALL behave exactly as the test asserts. (test: "renders the spec attribute into its shadow root with default options")
- WHEN the element is used as in "reads inline JSON from a child script and passes size, theme and chrome attributes" THE SYSTEM SHALL behave exactly as the test asserts. (test: "reads inline JSON from a child script and passes size, theme and chrome attributes")
- WHEN the element is used as in "fetches src and unwraps a v2 API response, then fires the render event" THE SYSTEM SHALL behave exactly as the test asserts. (test: "fetches src and unwraps a v2 API response, then fires the render event")
- WHEN the element is used as in "reports invalid JSON, a missing spec, failed fetches and render errors" THE SYSTEM SHALL behave exactly as the test asserts. (test: "reports invalid JSON, a missing spec, failed fetches and render errors")
- WHEN the element is used as in "re-renders when an option attribute changes and registers only once" THE SYSTEM SHALL behave exactly as the test asserts. (test: "re-renders when an option attribute changes and registers only once")

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T046`.
The last line must be `GATE PASS T046`. On `GATE FAIL T046 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not import `@plotlume/render` in `element.ts`; the renderer arrives as a parameter.
- Do not edit `packages/embed/src/index.ts`; seam S002 wires it.

## Done when

- `verify.ps1 -Card T046` prints `GATE PASS T046`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T046: Build the plotlume-chart custom element
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
