import { formatAmountString } from '../payrollFormatters';

import { amount, label, type Statement, type StatementLine, type StatementLoan } from './fnfModel';

const valuationDetails = (line: StatementLine): string[] => {
  const valuation = line.evidence?.valuation;
  if (!valuation) return [];
  const { basis, taxable_minor: taxable, exempt_minor: exempt } = valuation;
  const { monthly_minor: monthly, policy } = basis.facts;
  const details = [`Taxable ${amount(taxable)}; exempt ${amount(exempt)}.`];
  if (basis.half_days !== undefined && typeof monthly === 'number') {
    details.push(
      `${basis.half_days / 2} days; monthly salary basis ${amount(monthly)}; divisor ${policy.definition.divisorDays}; rounding ${policy.definition.rounding}.`
    );
  }
  if (
    basis.required_days !== undefined &&
    basis.served_days !== undefined &&
    basis.waived_days !== undefined &&
    basis.unserved_days !== undefined
  ) {
    details.push(
      `Required notice ${basis.required_days} days; served ${basis.served_days}; waived ${basis.waived_days}; unserved ${basis.unserved_days}.`
    );
  }
  return details;
};

export const sourceDetails = (line: StatementLine): string[] => [
  ...(line.source_id ? [`${label(line.kind)} source: ${line.source_id}`] : []),
  ...(line.approval_reference ? [`Approval: ${line.approval_reference}`] : []),
  ...(line.source_version ? [`Source version: ${line.source_version}`] : []),
  ...valuationDetails(line),
];

export const loanAmountDetails = (loan: StatementLoan): string[] => [
  `Opening debt ${formatAmountString(loan.opening)}`,
  `Principal recovered ${formatAmountString(loan.principalRecovered)}`,
  `Interest recovered ${formatAmountString(loan.interestRecovered)}`,
  `Closing debt ${formatAmountString(loan.closing)}`,
  ...(loan.unappliedCredit === undefined
    ? []
    : [`Unapplied Loan credit ${formatAmountString(loan.unappliedCredit)}`]),
];

export const loanDetails = (loan: StatementLoan): string[] => [
  `Loan ${loan.loanNumber} (${loan.loanId})`,
  ...loanAmountDetails(loan),
  ...(loan.postingIds.length ? [`Loan posting references: ${loan.postingIds.join(', ')}`] : []),
];

export const statementEvidence = (statement: Statement): { id: string; text: string }[] => {
  const name = statement.sources.find((line) => line.evidence?.valuation)?.evidence?.valuation
    ?.basis.facts.employee_name;
  const identity = [
    ...(name ? [`Employee: ${name}`] : []),
    ...(statement.employeeId ? [`Employee reference: ${statement.employeeId}`] : []),
    ...(statement.separationId ? [`Approved separation: ${statement.separationId}`] : []),
  ];
  return [
    ...identity.map((text) => ({ id: text, text })),
    ...statement.sources.flatMap((line) =>
      sourceDetails(line).map((text) => ({ id: `${line.source_id ?? line.kind}:${text}`, text }))
    ),
    ...(statement.loanReconciliation ?? []).flatMap((loan) =>
      loanDetails(loan).map((text) => ({ id: `${loan.loanId}:${text}`, text }))
    ),
  ];
};
