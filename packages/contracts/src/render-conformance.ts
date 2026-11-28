import { CHART_CATALOG, MARK_KINDS, type MarkKind } from './chart-catalog.js';
import type { ChartFixtureV2 } from './fixtures-v2.js';
import { allowedColors, resolvePalette, type ThemeMode } from './palette.js';
import { DEFAULT_HEIGHT, DEFAULT_WIDTH, MARK_ATTRIBUTE, SVG_NAMESPACE } from './render-api.js';

/**
 * Pure checks every renderer output must pass. Returns a list of problems; an empty list means the
 * SVG conforms. Used as `expect(checkChart(fixture, svg)).toEqual([])` in renderer tests.
 */

export interface ConformanceOptions {
  readonly theme?: ThemeMode;
  readonly width?: number;
  readonly height?: number;
}

export function escapeXmlText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Counts `data-pl-mark="<kind>"` attributes per kind. */
export function countMarks(svg: string): Partial<Record<MarkKind, number>> {
  const counts: Partial<Record<MarkKind, number>> = {};
  for (const match of svg.matchAll(new RegExp(`${MARK_ATTRIBUTE}="([a-z]+)"`, 'g'))) {
    const kind = match[1] as MarkKind;
    counts[kind] = (counts[kind] ?? 0) + 1;
  }
  return counts;
}

function unescapeXmlText(value: string): string {
  return value
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&amp;', '&');
}

/** Opening tags of all marks of `kind`, in document order. */
export function markTags(svg: string, kind: MarkKind): string[] {
  return [...svg.matchAll(new RegExp(`<[a-z]+ ${MARK_ATTRIBUTE}="${kind}"[^>]*>`, 'g'))].map(
    (match) => match[0],
  );
}

/** Value of `attribute` on every mark of `kind` ('' when absent), in document order. */
export function markAttributes(svg: string, kind: MarkKind, attribute: string): string[] {
  return markTags(svg, kind).map(
    (tag) => new RegExp(`\\s${attribute}="([^"]*)"`).exec(tag)?.[1] ?? '',
  );
}

/** Tooltip text (the `<title>` child, unescaped) of every mark of `kind` ('' when absent), in document order. */
export function markTooltips(svg: string, kind: MarkKind): string[] {
  return [
    ...svg.matchAll(
      new RegExp(`<([a-z]+) ${MARK_ATTRIBUTE}="${kind}"[^>]*?(/?)>(<title>([^<]*)</title>)?`, 'g'),
    ),
  ].map((match) => (match[2] === '/' ? '' : unescapeXmlText(match[4] ?? '')));
}

/** Returns problems with tag nesting. Accepts the subset of XML the renderer writes. */
export function checkWellFormed(svg: string): string[] {
  const problems: string[] = [];
  const stack: string[] = [];
  for (const match of svg.matchAll(/<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g)) {
    const [, closing, name = '', , selfClosing] = match;
    if (closing) {
      const open = stack.pop();
      if (open !== name) problems.push(`closing </${name}> does not match <${open ?? 'nothing'}>`);
    } else if (!selfClosing) {
      stack.push(name);
    }
  }
  if (stack.length > 0) problems.push(`unclosed tags: ${stack.join(', ')}`);
  const stripped = svg.replace(/<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g, '');
  if (/[<>]/.test(stripped)) problems.push('stray < or > outside a tag (text must be escaped)');
  return problems;
}

export function checkChart(
  fixture: ChartFixtureV2,
  svg: string,
  options: ConformanceOptions = {},
): string[] {
  const problems: string[] = [];
  const width = options.width ?? DEFAULT_WIDTH;
  const height = options.height ?? DEFAULT_HEIGHT;
  const spec = fixture.spec;

  if (!svg.startsWith('<svg ')) problems.push('output must start with "<svg "');
  if (!svg.endsWith('</svg>')) problems.push('output must end with "</svg>"');
  if (!svg.includes(`xmlns="${SVG_NAMESPACE}"`)) problems.push('missing xmlns');
  if (!svg.includes(`viewBox="0 0 ${width} ${height}"`))
    problems.push(`viewBox must be "0 0 ${width} ${height}"`);
  if (!svg.includes(`width="${width}"`) || !svg.includes(`height="${height}"`)) {
    problems.push('root width and height must match the requested size');
  }
  if (!svg.includes('role="img"')) problems.push('missing role="img"');
  const title = /<title id="[\w-]+-title">([^<]*)<\/title>/.exec(svg);
  if (!title || title[1] !== escapeXmlText(spec.title))
    problems.push('first <title> must hold the escaped spec title');
  const desc = /<desc id="[\w-]+-desc">([^<]*)<\/desc>/.exec(svg);
  if (!desc || desc[1] !== escapeXmlText(spec.description))
    problems.push('<desc> must hold the escaped spec description');

  problems.push(...checkWellFormed(svg));

  for (const forbidden of [
    '<script',
    '<foreignObject',
    'NaN',
    'undefined',
    'Infinity',
    '[object',
    'javascript:',
  ]) {
    if (svg.includes(forbidden)) problems.push(`forbidden text in output: ${forbidden}`);
  }
  if (/\son[a-z]+="/i.test(svg)) problems.push('event handler attributes are not allowed');
  if (/\sstyle="/.test(svg))
    problems.push('style attributes are not allowed; use presentation attributes');
  for (const match of svg.matchAll(/\s[\w:-]+="([^"]*)"/g)) {
    if (/\d\.\d{3,}/.test(match[1] ?? '')) {
      problems.push(`unrounded number in attribute: ${match[0].trim()}`);
      break;
    }
  }

  const counts = countMarks(svg);
  const allowedKinds = new Set<MarkKind>(CHART_CATALOG[fixture.type].marks);
  for (const kind of MARK_KINDS) {
    const actual = counts[kind] ?? 0;
    const expected = fixture.marks[kind];
    if (expected !== undefined && actual !== expected) {
      problems.push(`expected ${expected} "${kind}" marks, found ${actual}`);
    }
    if (actual > 0 && !allowedKinds.has(kind))
      problems.push(`mark kind "${kind}" is not allowed for ${fixture.type}`);
  }

  const palette = resolvePalette(options.theme, spec.theme);
  const colors = allowedColors(palette);
  const seen = new Set<string>();
  for (const match of svg.matchAll(/\s(fill|stroke|stop-color)="([^"]*)"/g)) {
    const value = match[2] ?? '';
    if (value === 'none' || colors.has(value) || seen.has(value)) continue;
    seen.add(value);
    problems.push(`color outside the palette: ${match[1]}="${value}"`);
  }
  if (!svg.includes(`fill="${palette.background}"`))
    problems.push('background rect must use palette.background');
  return problems;
}
