import { describe, expect, it } from 'vitest';

import { formatAmountString, formatInr } from './payrollFormatters';

describe('payroll monetary display', () => {
  it('retains cents in earnings and recovery values', () => {
    expect(formatInr(1234.5)).toBe('₹1,234.50');
    expect(formatAmountString('1234.56')).toBe('₹1,234.56');
    expect(formatAmountString('0.0000')).toBe('₹0.00');
    expect(formatAmountString('-0.50')).toBe('-₹0.50');
  });
});
