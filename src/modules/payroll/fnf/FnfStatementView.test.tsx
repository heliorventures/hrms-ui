// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { createFnfStatementPdf } from './fnfStatementPdf';
import { FnfStatementView } from './FnfStatementView';

afterEach(cleanup);

const statement = {
  version: 2,
  revision: 7,
  fingerprint: 'sealed-exact-source-fingerprint',
  valueDate: '2026-12-18',
  employeeId: 'actual-employee',
  separationId: 'approved-separation',
  finalized: true,
  sources: [
    {
      kind: 'LEAVE_ENCASHMENT',
      source_id: 'approved-leave-valuation',
      source_version: 'approved-leave-source-version',
      approval_reference: 'independent-valuation-approval',
      gross_minor: 200000,
      prior_paid_minor: 0,
      prior_transferred_minor: 0,
      withholding_minor: 0,
      selected_minor: 200000,
      direction: 'PAYABLE',
      evidence: {
        valuation: {
          taxable_minor: 200000,
          exempt_minor: 0,
          basis: {
            half_days: 12,
            facts: {
              employee_name: 'Synthetic Employee',
              monthly_minor: 1000000,
              policy: { definition: { divisorDays: 30, rounding: 'HALF_UP' } },
            },
          },
        },
      },
    },
  ],
  controls: {
    gross_minor: 200000,
    withholding_minor: 0,
    other_collected_minor: 0,
    other_outstanding_minor: 0,
    loan_collected_minor: 200000,
    loan_outstanding_minor: 800000,
    cash_minor: 0,
  },
  loanReconciliation: [
    {
      loanId: 'real-loan',
      loanNumber: 'LN-OWNED',
      opening: '10000',
      principalRecovered: '2000',
      interestRecovered: '0',
      closing: '8000',
      unappliedCredit: '25',
      postingIds: ['real-posting'],
    },
  ],
};

describe('sealed final statement evidence', () => {
  it('shows the exact employee, approved source and leave valuation basis', () => {
    render(<FnfStatementView statement={statement} />);
    expect(screen.getByText(/Synthetic Employee/)).toBeTruthy();
    expect(screen.getByText(/approved-leave-valuation/)).toBeTruthy();
    expect(screen.getByText(/independent-valuation-approval/)).toBeTruthy();
    expect(screen.getByText(/6 days/)).toBeTruthy();
    expect(screen.getByText(/divisor 30/)).toBeTruthy();
    expect(screen.getByText(/HALF_UP/)).toBeTruthy();
  });
  it('keeps recovered principal, interest, residual debt and cash status distinct', () => {
    render(
      <FnfStatementView
        statement={statement}
        cash={{ status: 'NO_CASH_DUE', issuedMinor: 0, outstandingMinor: 0 }}
      />
    );
    expect(screen.getByText(/LN-OWNED/)).toBeTruthy();
    expect(screen.getByText(/Principal recovered/)).toBeTruthy();
    expect(screen.getByText(/Interest recovered/)).toBeTruthy();
    expect(screen.getByText(/Closing debt/)).toBeTruthy();
    expect(screen.getByText(/Unapplied Loan credit/)).toBeTruthy();
    expect(screen.getByText(/real-posting/)).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain('no cash due');
    const pdf = createFnfStatementPdf(statement).output().replace(/\0/g, '');
    for (const evidence of [
      'Synthetic Employee',
      'approved-leave-valuation',
      'independent-valuation-approval',
      '6 days',
      'divisor 30',
      'HALF_UP',
      'LN-OWNED',
      'Principal recovered',
      'INR 2,000.00',
      'Interest recovered',
      'Closing debt',
      'Unapplied Loan credit',
      'real-posting',
    ])
      expect(pdf).toContain(evidence);
  });
});
