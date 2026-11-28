import {
  DEFAULT_EMBED_SCRIPT_URL,
  EMBED_ELEMENT_NAME,
  RenderError,
  type EmbedSnippetOptions,
  type ToEmbedSnippet,
} from '@plotlume/contracts/render-api';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';

import { escapeXml } from '../kernel/index.js';

/** HTML for any static page: the module script plus <plotlume-chart> holding the spec as inline JSON. */
export const toEmbedSnippet: ToEmbedSnippet = (
  input: unknown,
  options: EmbedSnippetOptions = {},
) => {
  const parsed = chartSpecV2Schema.safeParse(input);
  if (!parsed.success) throw new RenderError('invalid_spec', 'Chart spec is not a valid v2 spec');
  const json = JSON.stringify(parsed.data).replaceAll('<', '\\u003c');
  const attributes = [
    options.theme === undefined ? '' : ` theme="${options.theme}"`,
    options.height === undefined ? '' : ` height="${options.height}"`,
  ].join('');
  return [
    `<script type="module" src="${escapeXml(options.scriptUrl ?? DEFAULT_EMBED_SCRIPT_URL)}"></script>`,
    `<${EMBED_ELEMENT_NAME}${attributes}>`,
    `  <script type="application/json">${json}</script>`,
    `</${EMBED_ELEMENT_NAME}>`,
    '',
  ].join('\n');
};
