// @vitest-environment node
import { describe, expect, it } from 'vitest';

import type { Statement } from './fnfModel';
import { createFnfStatementPdf } from './fnfStatementPdf';

const statement: Statement = {
  version: 2,
  revision: 1,
  fingerprint: 'a'.repeat(64),
  valueDate: '2026-12-19',
  employeeId: 'actual-employee-reference',
  separationId: 'approved-separation-reference',
  finalized: true,
  sources: Array.from({ length: 10 }, (_, index) => ({
    kind: 'PAYROLL',
    source_id: `approved-salary-source-${index}`,
    source_version: 'b'.repeat(64),
    approval_reference: `independent-salary-approval-${index}`,
    gross_minor: 200000,
    prior_paid_minor: 0,
    prior_transferred_minor: 0,
    withholding_minor: 0,
    selected_minor: 200000,
    direction: 'PAYABLE',
  })),
  controls: {
    gross_minor: 2000000,
    withholding_minor: 0,
    other_collected_minor: 0,
    other_outstanding_minor: 0,
    loan_collected_minor: 1600000,
    loan_outstanding_minor: 6680000,
    cash_minor: 400000,
  },
  loanReconciliation: Array.from({ length: 8 }, (_, index) => ({
    loanId: `actual-loan-${index}`,
    loanNumber: `LN-TEST-${index}`,
    opening: String(10000 + index * 100),
    principalRecovered: '2000',
    interestRecovered: '0',
    closing: String(8000 + index * 100),
    postingIds: [`actual-posting-${index}`],
  })),
};

describe('issued FNF PDF layout', () => {
  it('leads with financial facts and preserves page context and whole Loan amount blocks', () => {
    const pdf = createFnfStatementPdf(statement);
    const text = pdf.output();
    const pages = [...text.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)].map(
      (match) => match[1]
    );
    expect(pages.length).toBe(pdf.getNumberOfPages());
    expect(pages.length).toBeGreaterThan(1);
    expect(text.indexOf('Financial summary')).toBeGreaterThan(-1);
    expect(text.indexOf('Financial summary')).toBeLessThan(text.indexOf('Audit references'));
    expect(text.indexOf('Cash payable')).toBeLessThan(text.indexOf('approved-salary-source-0'));
    for (const [index, page] of pages.entries()) {
      expect(page).toContain('Full and final settlement statement');
      expect(page).toContain('Employee: actual-employee-reference');
      expect(page).toContain('Value date 2026-12-19');
      expect(page).toContain(`Page ${index + 1} of ${pages.length}`);
    }
    for (const [index, loan] of (statement.loanReconciliation ?? []).entries()) {
      const page = pages.find((page) => page.includes(`Loan ${loan.loanNumber}`));
      const closing = (8000 + index * 100).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      expect(page).toContain(`Closing debt INR ${closing}`);
      expect(text).toContain(`actual-posting-${index}`);
    }
    expect(text).toContain(statement.fingerprint);
    expect(text).toContain('approved-separation-reference');
    expect(text).toContain('independent-salary-approval-9');
  });
});
