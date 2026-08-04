import { describe, expect, it } from 'vitest';

import { formatOptionsSchema } from './chart-options.js';

describe('number format options', () => {
  it('requires an ISO currency code when style is currency', () => {
    expect(() => formatOptionsSchema.parse({ value: { style: 'currency' } })).toThrow(/currency/i);
  });

  it('rejects a minimum fraction digit count above the maximum', () => {
    expect(() =>
      formatOptionsSchema.parse({
        value: { style: 'decimal', minimumFractionDigits: 3, maximumFractionDigits: 2 },
      }),
    ).toThrow(/fraction/i);
  });

  it('produces options accepted by Intl.NumberFormat', () => {
    const parsed = formatOptionsSchema.parse({
      locale: 'en-US',
      value: {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
        notation: 'compact',
      },
    });
    expect(() => new Intl.NumberFormat(parsed.locale, parsed.value).format(1_234)).not.toThrow();
  });
});
