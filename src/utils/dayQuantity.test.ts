import { describe, expect, it } from 'vitest';

import { formatDayQuantity, isHalfDayQuantity } from './dayQuantity';

describe('day quantities', () => {
  it('shows whole and half days without storage precision noise', () => {
    expect(formatDayQuantity('1.0000')).toBe('1');
    expect(formatDayQuantity('01.5000')).toBe('1.5');
    expect(formatDayQuantity('0.0000')).toBe('0');
    expect(formatDayQuantity('-0.5000')).toBe('-0.5');
    expect(formatDayQuantity(null)).toBe('—');
  });

  it('does not round legacy fractional balances into a different usable balance', () => {
    expect(formatDayQuantity('0.8226')).toBe('Review required');
    expect(formatDayQuantity('0.2')).toBe('Review required');
    expect(formatDayQuantity('0.50000000000000001')).toBe('Review required');
    expect(formatDayQuantity('NaN')).toBe('Review required');
  });

  it('validates the exact decimal quantity rather than a floating point approximation', () => {
    expect(isHalfDayQuantity('100.5000')).toBe(true);
    expect(isHalfDayQuantity('0.50000000000000001')).toBe(false);
    expect(isHalfDayQuantity('1e3')).toBe(false);
    expect(isHalfDayQuantity('')).toBe(false);
  });
});
