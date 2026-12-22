// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import type { PayrollRegister } from '../taxProjectionTypes';

import { PayrollRegisterTable } from './PayrollRegisterTable';

afterEach(cleanup);
it('pages stored employees while retaining complete control totals and canonical zero columns', () => {
  const register: PayrollRegister = {
    cycle_id: 'cycle',
    revision: 5,
    fingerprint: 'source',
    register_fingerprint: 'register',
    period: '2026-12',
    approval_policy_revision: 0,
    currency: 'INR',
    status: 'SUBMITTED',
    total_count: 26,
    offset: 0,
    columns: [
      'earning:STATUTORY_BONUS',
      'earning:PERFORMANCE_BONUS',
      'earning:INCENTIVE',
      'cash_payable',
    ],
    rows: Array.from({ length: 26 }, (_, index) => ({
      employee_id: String(index),
      employee: `Employee ${index + 1}`,
      outcome: 'READY',
      reason: null,
      values: {
        'earning:STATUTORY_BONUS': '0.00',
        'earning:PERFORMANCE_BONUS': '0.00',
        'earning:INCENTIVE': '0.00',
        cash_payable: '10.00',
      },
      evidence: null,
    })),
    totals: {
      'earning:STATUTORY_BONUS': '0.00',
      'earning:PERFORMANCE_BONUS': '0.00',
      'earning:INCENTIVE': '0.00',
      cash_payable: '260.00',
    },
  };
  render(<PayrollRegisterTable register={register} />);
  expect(screen.getByRole('columnheader', { name: 'Statutory Bonus' })).toBeTruthy();
  expect(screen.getByRole('columnheader', { name: 'Performance Bonus' })).toBeTruthy();
  expect(screen.getByRole('columnheader', { name: 'Incentives' })).toBeTruthy();
  expect(screen.queryByText('Employee 26')).toBeNull();
  expect(screen.getByText('260.00')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Next employees' }));
  expect(screen.getByText('Employee 26')).toBeTruthy();
  expect(screen.getByText('260.00')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Next employees' })).toHaveProperty('disabled', true);
});
