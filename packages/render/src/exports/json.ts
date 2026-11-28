import { RenderError, type ToCanonicalJson } from '@plotlume/contracts/render-api';
import { chartSpecV2Schema } from '@plotlume/contracts/spec-v2';

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort())
      out[key] = sortKeys((value as Record<string, unknown>)[key]);
    return out;
  }
  return value;
}

/** The validated spec as JSON with object keys sorted, two-space indent and a trailing newline. */
export const toCanonicalJson: ToCanonicalJson = (input: unknown) => {
  const parsed = chartSpecV2Schema.safeParse(input);
  if (!parsed.success) throw new RenderError('invalid_spec', 'Chart spec is not a valid v2 spec');
  return `${JSON.stringify(sortKeys(parsed.data), null, 2)}\n`;
};
