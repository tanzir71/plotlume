import type { ChartSpecV2 } from '@plotlume/contracts/spec-v2';
import type { ToMermaid } from '@plotlume/contracts/render-api';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';
import { RenderError } from '@plotlume/contracts/render-api';

import { labelAt, numberAt } from '../kernel/index.js';

function quote(text: string): string {
  return `"${text.replaceAll('"', "'")}"`;
}

function xyChart(
  spec: ChartSpecV2,
  xKey: string,
  keys: readonly string[],
  kind: 'line' | 'bar',
  horizontal: boolean,
): string {
  const labels = spec.data.map((row) => quote(labelAt(row, xKey)));
  const lines = [
    `xychart-beta${horizontal ? ' horizontal' : ''}`,
    `  title ${quote(spec.title)}`,
    `  x-axis [${labels.join(', ')}]`,
  ];
  for (const key of keys) {
    const values = spec.data.map((row) => String(numberAt(row, key) ?? 0));
    lines.push(`  ${kind} [${values.join(', ')}]`);
  }
  return `${lines.join('\n')}\n`;
}

/** Mermaid source for line, multi-line, column, bar, pie and donut specs; null for every other type. */
export const toMermaid: ToMermaid = (input: unknown) => {
  const parsed = chartSpecV2Schema.safeParse(input);
  if (!parsed.success) throw new RenderError('invalid_spec', 'Chart spec is not a valid v2 spec');
  const spec = parsed.data;
  const e = spec.encoding;
  switch (spec.type) {
    case 'line':
    case 'multi-line':
      return xyChart(
        spec,
        e.x!,
        e.series!.map((s) => s.key),
        'line',
        false,
      );
    case 'column':
      return xyChart(spec, e.category!, [e.value!], 'bar', false);
    case 'bar':
      return xyChart(spec, e.category!, [e.value!], 'bar', true);
    case 'pie':
    case 'donut': {
      const lines = [`pie title ${spec.title.replaceAll('\n', ' ')}`];
      for (const row of spec.data)
        lines.push(`  ${quote(labelAt(row, e.category!))} : ${numberAt(row, e.value!) ?? 0}`);
      return `${lines.join('\n')}\n`;
    }
    default:
      return null;
  }
};
