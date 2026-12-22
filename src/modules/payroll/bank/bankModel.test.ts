import { describe, expect, it } from 'vitest';

import { formatMinor, prepareSelections, templateDefinition } from './bankModel';

describe('bank payment review', () => {
  it('formats checked minor amounts without floating point or losing precision', () => {
    expect(formatMinor('9007199254740993')).toBe('90071992547409.93');
    expect(formatMinor('1')).toBe('0.01');
    expect(formatMinor('0')).toBe('0.00');
  });
  it('requires explicit reviewed beneficiary details and a valid two-decimal amount', () => {
    const candidate = {
      liabilityId: 'liability',
      employeeId: 'employee',
      sourceVersion: 'v1',
      bankId: 'bank',
      bankUpdatedAt: '2026-12-17T00:00:00Z',
      available: '100.00',
      name: 'Employee',
      employeeCode: 'E1',
      maskedAccount: '***0123',
      ifsc: 'ABCD0123456',
      blockedReason: null,
    };
    expect(
      prepareSelections({
        liability: { ...candidate, amount: '80.50', beneficiaryName: 'Reviewed name' },
      })[0]
    ).toMatchObject({ amount: '80.50', beneficiaryName: 'Reviewed name', sourceVersion: 'v1' });
    expect(() =>
      prepareSelections({
        liability: { ...candidate, amount: '0.001', beneficiaryName: 'Employee' },
      })
    ).toThrow();
    expect(() =>
      prepareSelections({
        liability: { ...candidate, amount: '100.01', beneficiaryName: 'Employee' },
      })
    ).toThrow();
    expect(() =>
      prepareSelections({
        liability: { ...candidate, bankId: null, amount: '80', beneficiaryName: 'Employee' },
      })
    ).toThrow();
  });
  it('provides required fields in an editable ordered bank CSV definition', () => {
    expect(templateDefinition().columns.map((column) => column.field)).toEqual([
      'employeeCode',
      'beneficiaryName',
      'accountNumber',
      'ifsc',
      'amount',
      'valueDate',
      'reference',
      'narration',
    ]);
  });
});
