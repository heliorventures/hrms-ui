// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { createPayslipPdf } from '../utils/payslipPdfLayout';

import type { PayslipDocModel } from './PayslipDocument';
import PayslipSheet from './PayslipSheet';
import PayslipTableSheet from './PayslipTableSheet';

afterEach(cleanup);

const canonical = [
  ['STATUTORY_BONUS', 'Statutory Bonus'],
  ['PERFORMANCE_BONUS', 'Performance Bonus'],
  ['INCENTIVE', 'Incentives'],
] as const;

const slip = (template: string): PayslipDocModel => ({
  id: 'slip',
  grossSalary: '0.00',
  totalDeductions: '0.00',
  netSalary: '0.00',
  status: 'GENERATED',
  generatedAt: '2026-12-17T00:00:00Z',
  lines: [],
  presentation: {
    template,
    employeeDetails: [],
    statement: null,
    lines: canonical.map(([code, name]) => ({
      id: code,
      code,
      name,
      componentType: 'EARNING',
      amount: '0.00',
    })),
  },
});

for (const template of ['EXISTING', 'TABLE']) {
  it(`retains the three canonical zero rows in ${template} browser/print markup and generated PDF`, () => {
    const Sheet = template === 'TABLE' ? PayslipTableSheet : PayslipSheet;
    const document = slip(template);
    const props = {
      headerTitle: 'Fixture company',
      employeeName: 'Fixture employee',
      employeeCode: 'E001',
      periodLabel: 'December 2026',
      slip: document,
      labelForLine: () => 'earning',
    };
    const { container } = render(<Sheet {...props} />);
    for (const [, name] of canonical) expect(screen.getByText(name)).toBeTruthy();
    expect(container.querySelector('#payslip-print-sheet')).toBeTruthy();
    const pdf = createPayslipPdf(
      {
        companyLine: 'Fixture company',
        periodLabel: 'December 2026',
        employeeName: 'Fixture employee',
        employeeCode: 'E001',
      },
      document,
      () => 'earning'
    ).output();
    for (const [, name] of canonical) expect(pdf).toContain(name);
  });
}
