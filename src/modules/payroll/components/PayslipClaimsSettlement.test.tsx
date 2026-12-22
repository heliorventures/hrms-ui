// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { createPayslipPdf } from '../utils/payslipPdfLayout';

import type { PayslipDocModel } from './PayslipDocument';
import PayslipSheet from './PayslipSheet';
import PayslipTableSheet from './PayslipTableSheet';

afterEach(cleanup);

// Monetary values from the retained restricted-runtime claims acceptance:
// salary 10,000 + reviewed reimbursements 650 - prior salary cash 3,000.
// The salary's immutable gross/net stay separate from the remaining cash payable.
const issuedClaims = (template: string): PayslipDocModel => ({
  id: 'owned-issued-claims',
  grossSalary: '10000.00',
  totalDeductions: '0.00',
  netSalary: '10000.00',
  status: 'GENERATED',
  generatedAt: '2026-12-18T00:00:00Z',
  lines: [],
  presentation: {
    template,
    employeeDetails: [],
    lines: [
      {
        id: 'payables-REIMBURSEMENT',
        code: 'REIMBURSEMENT',
        name: 'REIMBURSEMENT',
        componentType: 'REIMBURSEMENT',
        amount: '650.00',
      },
    ],
    statement: {
      gross: '10000.00',
      incentive: '0.00',
      total_deductions: '0.00',
      net_earned: '10000.00',
      advance_already_paid: '3000.00',
      remaining_payable: '7650.00',
      lwp_amount: '0.00',
      lwp_days: '0',
      lwp_divisor: '30',
      lwp_basis_amount: '10000.00',
      gross_rule: 'FIXED_MINUS_LWP',
    },
  },
});

it.each(['EXISTING', 'TABLE'])(
  'preserves the reviewed claims cash settlement in %s browser/print and PDF',
  (template) => {
    const slip = issuedClaims(template);
    const Sheet = template === 'TABLE' ? PayslipTableSheet : PayslipSheet;
    render(
      <Sheet
        headerTitle="Synthetic company"
        employeeName="Synthetic employee"
        employeeCode="E001"
        periodLabel="October 2026"
        slip={slip}
        labelForLine={() => 'Unused raw component'}
      />
    );
    expect(screen.getAllByText('REIMBURSEMENT')[0]?.closest('tr')?.textContent).toContain('650.00');
    expect(screen.getByText('Salary already paid as advance').parentElement?.textContent).toContain(
      '3,000.00'
    );
    expect(screen.getByText('Remaining payable').parentElement?.textContent).toContain('7,650.00');
    const pdf = createPayslipPdf(
      {
        companyLine: 'Synthetic company',
        periodLabel: 'October 2026',
        employeeName: 'Synthetic employee',
        employeeCode: 'E001',
      },
      slip,
      () => 'Unused raw component'
    ).output();
    expect(pdf).toContain('650.00');
    expect(pdf).toContain('Advance already paid: INR 3,000.00');
    expect(pdf).toContain('Remaining payable: INR 7,650.00');
  }
);
