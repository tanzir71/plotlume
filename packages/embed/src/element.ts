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
