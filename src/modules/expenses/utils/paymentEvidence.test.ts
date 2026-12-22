import { describe, expect, it } from 'vitest';

import { paymentEvidence } from './paymentEvidence';

describe('observed expense cash evidence', () => {
  it('requires exact positive cash, a real value date and independent evidence', () => {
    expect(() => paymentEvidence('0', '2026-12-17', 'bank report')).toThrow();
    expect(() => paymentEvidence('12.345', '2026-12-17', 'bank report')).toThrow();
    expect(() => paymentEvidence('12', '2026-02-30', 'bank report')).toThrow();
    expect(() => paymentEvidence('12', '2026-12-17', ' ')).toThrow();
  });
  it('preserves decimal cents and the actual date without creating a payment', () => {
    expect(paymentEvidence('12.50', '2026-12-17', ' statement item 6 ')).toEqual({
      amount: '12.50',
      value_date: '2026-12-17',
      evidence_reference: 'statement item 6',
    });
  });
});
