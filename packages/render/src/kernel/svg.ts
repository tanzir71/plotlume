import type { MarkKind } from '@plotlume/contracts/chart-catalog';
import { MARK_ATTRIBUTE } from '@plotlume/contracts/render-api';

/** SVG string building. Every number written into the SVG goes through `num`. */

export type AttrValue = string | number | null | undefined;
export type Attrs = Readonly<Record<string, AttrValue>>;
export type Point = readonly [number, number];

export function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Rounds to 2 decimals and drops trailing zeros. Throws RangeError for NaN or Infinity. */
export function num(value: number): string {
  if (!Number.isFinite(value)) throw new RangeError(`Cannot write non-finite number ${value}`);
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

/** Serializes attributes in insertion order with a leading space. Skips null and undefined. */
export function attrs(attributes: Attrs): string {
  let out = '';
  for (const [name, value] of Object.entries(attributes)) {
    if (value === null || value === undefined) continue;
    out += ` ${name}="${typeof value === 'number' ? num(value) : escapeXml(value)}"`;
  }
  return out;
}

/** `<tag attrs/>` when there are no children, otherwise `<tag attrs>children</tag>`. */
export function el(
  tag: string,
  attributes: Attrs = {},
  children: string | readonly string[] = '',
): string {
  const inner = typeof children === 'string' ? children : children.join('');
  return inner === ''
    ? `<${tag}${attrs(attributes)}/>`
    : `<${tag}${attrs(attributes)}>${inner}</${tag}>`;
}

/** `<text>` with escaped content. */
export function textEl(content: string, attributes: Attrs): string {
  return `<text${attrs(attributes)}>${escapeXml(content)}</text>`;
}

/** A data mark: adds `data-pl-mark` first, and a `<title>` tooltip child when `tooltip` is given. */
export function mark(kind: MarkKind, tag: string, attributes: Attrs, tooltip?: string): string {
  const all: Attrs = { [MARK_ATTRIBUTE]: kind, ...attributes };
  return tooltip === undefined
    ? el(tag, all)
    : el(tag, all, `<title>${escapeXml(tooltip)}</title>`);
}

/** A data mark that is text, e.g. a KPI value: `<text data-pl-mark=kind ...>escaped content</text>`. */
export function markText(kind: MarkKind, content: string, attributes: Attrs): string {
  return `<text${attrs({ [MARK_ATTRIBUTE]: kind, ...attributes })}>${escapeXml(content)}</text>`;
}

/** A data mark made of several shapes: `<g data-pl-mark=kind>` around `children`. */
export function markGroup(
  kind: MarkKind,
  attributes: Attrs,
  children: readonly string[],
  tooltip?: string,
): string {
  const title = tooltip === undefined ? '' : `<title>${escapeXml(tooltip)}</title>`;
  return el('g', { [MARK_ATTRIBUTE]: kind, ...attributes }, title + children.join(''));
}

export function linePath(points: readonly Point[]): string {
  return points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${num(x)} ${num(y)}`).join('');
}

/** Step-after path: horizontal to the next x, then vertical. */
export function stepPath(points: readonly Point[]): string {
  let d = '';
  points.forEach(([x, y], i) => {
    if (i === 0) d += `M${num(x)} ${num(y)}`;
    else d += `H${num(x)}V${num(y)}`;
  });
  return d;
}

/** Closed area: `top` left to right, then `bottom` right to left. */
export function areaPath(top: readonly Point[], bottom: readonly Point[]): string {
  if (top.length === 0) return '';
  const back = [...bottom].reverse();
  return `${linePath(top)}${back.map(([x, y]) => `L${num(x)} ${num(y)}`).join('')}Z`;
}

/** Point on a circle. Angle in radians, 0 points up, positive is clockwise. */
export function polar(cx: number, cy: number, radius: number, angle: number): Point {
  return [cx + radius * Math.sin(angle), cy - radius * Math.cos(angle)];
}

/**
 * Annular sector from `startAngle` to `endAngle` (radians, 0 up, clockwise). `innerRadius` 0 gives
 * a pie slice. A sweep of 2π or more draws a full ring.
 */
export function arcPath(
  cx: number,
  cy: number,
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number,
): string {
  const sweep = endAngle - startAngle;
  if (sweep >= Math.PI * 2 - 1e-9) {
    const outer = `M${num(cx)} ${num(cy - outerRadius)}A${num(outerRadius)} ${num(outerRadius)} 0 1 1 ${num(cx)} ${num(cy + outerRadius)}A${num(outerRadius)} ${num(outerRadius)} 0 1 1 ${num(cx)} ${num(cy - outerRadius)}Z`;
    if (innerRadius <= 0) return outer;
    return `${outer}M${num(cx)} ${num(cy - innerRadius)}A${num(innerRadius)} ${num(innerRadius)} 0 1 0 ${num(cx)} ${num(cy + innerRadius)}A${num(innerRadius)} ${num(innerRadius)} 0 1 0 ${num(cx)} ${num(cy - innerRadius)}Z`;
  }
  const large = sweep > Math.PI ? 1 : 0;
  const [x0, y0] = polar(cx, cy, outerRadius, startAngle);
  const [x1, y1] = polar(cx, cy, outerRadius, endAngle);
  let d = `M${num(x0)} ${num(y0)}A${num(outerRadius)} ${num(outerRadius)} 0 ${large} 1 ${num(x1)} ${num(y1)}`;
  if (innerRadius <= 0) return `${d}L${num(cx)} ${num(cy)}Z`;
  const [x2, y2] = polar(cx, cy, innerRadius, endAngle);
  const [x3, y3] = polar(cx, cy, innerRadius, startAngle);
  d += `L${num(x2)} ${num(y2)}A${num(innerRadius)} ${num(innerRadius)} 0 ${large} 0 ${num(x3)} ${num(y3)}Z`;
  return d;
}
