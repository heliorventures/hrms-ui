import { jsPDF } from 'jspdf';

import { amount, label, type Issued, type Statement } from './fnfModel';
import { createFnfPdfLayout } from './fnfStatementPdfLayout';
import { loanAmountDetails, sourceDetails } from './fnfStatementPresentation';

type Layout = ReturnType<typeof createFnfPdfLayout>;

const controlLabels: Partial<Record<string, string>> = {
  gross_minor: 'Gross / source dues',
  withholding_minor: 'Tax withholding',
  other_collected_minor: 'Other recovery collected',
  other_outstanding_minor: 'Other recovery outstanding',
  loan_collected_minor: 'Loan recovered',
  loan_outstanding_minor: 'Loan debt outstanding',
  cash_minor: 'Cash payable',
};

const writeAmounts = (layout: Layout, statement: Statement, cash?: Issued['cash']) => {
  layout.block(
    'Financial summary',
    Object.entries(statement.controls).map(
      ([key, value]) =>
        `${controlLabels[key] ?? label(key.replace(/_minor$/, ''))}: ${amount(value)}`
    )
  );
  layout.block('Cash status', [
    ...(cash
      ? [
          `${label(cash.status)} | Issued ${amount(cash.issuedMinor)} | Outstanding ${amount(cash.outstandingMinor)}`,
        ]
      : []),
    'Issuance is distinct from cash payment. Outstanding recovery remains due.',
  ]);
  for (const loan of statement.loanReconciliation ?? [])
    layout.block(`Loan ${loan.loanNumber}`, loanAmountDetails(loan));
  for (const source of statement.sources)
    layout.block(`Component: ${label(source.kind)}`, [
      `Gross/due ${amount(source.gross_minor)}; selected outstanding ${amount(source.selected_minor)}`,
      `Previously paid ${amount(source.prior_paid_minor)}; previously transferred ${amount(source.prior_transferred_minor)}`,
      `Withholding ${amount(source.withholding_minor)}; direction ${label(source.direction)}`,
    ]);
};

const writeAudit = (layout: Layout, statement: Statement) => {
  layout.block('Audit references', [
    ...(statement.employeeId ? [`Employee reference: ${statement.employeeId}`] : []),
    ...(statement.separationId ? [`Approved separation: ${statement.separationId}`] : []),
    `Approved statement fingerprint: ${statement.fingerprint}`,
  ]);
  for (const source of statement.sources)
    layout.block(`Source: ${label(source.kind)}`, sourceDetails(source));
  for (const loan of statement.loanReconciliation ?? [])
    layout.block(`Loan references: ${loan.loanNumber}`, [
      `Loan reference: ${loan.loanId}`,
      ...(loan.postingIds.length ? [`Loan posting references: ${loan.postingIds.join(', ')}`] : []),
    ]);
};

const employeeLabel = (statement: Statement) => {
  const name = statement.sources.find((line) => line.evidence?.valuation)?.evidence?.valuation
    ?.basis.facts.employee_name;
  return name ?? statement.employeeId ?? 'Employee';
};

export const createFnfStatementPdf = (statement: Statement, cash?: Issued['cash']) => {
  const pdf = new jsPDF();
  const layout = createFnfPdfLayout(pdf, {
    employee: employeeLabel(statement),
    valueDate: statement.valueDate,
    revision: statement.revision,
    fingerprint: statement.fingerprint,
  });
  writeAmounts(layout, statement, cash);
  writeAudit(layout, statement);
  layout.finish();
  return pdf;
};

export const downloadFnfStatement = (statement: Statement, cash?: Issued['cash']) => {
  createFnfStatementPdf(statement, cash).save(`full-and-final-${statement.revision}.pdf`);
};
