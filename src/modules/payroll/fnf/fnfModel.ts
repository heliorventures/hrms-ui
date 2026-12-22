import { formatInr } from '../payrollFormatters';

export type FnfCase = {
  separationId: string;
  employeeName: string;
  employeeCode: string;
  status: string;
};
export type Stage = {
  fnf_id: string;
  revision: number;
  fingerprint: string;
  status: string;
  prepared_by: string;
};
export type Valuation = {
  id: string;
  revision: number;
  kind: string;
  gross_minor: number;
  withholding_minor: number;
  source_version: string;
  created_by: string;
  basis: { source_key: string };
};
export type ValuationRow = { valuation: Valuation; approval: { decision: string } | null };
export type Liability = {
  id: string;
  source_kind: string;
  amount_minor: number;
  outstanding_minor: number;
  available_minor: number;
};
export type Candidates = {
  valuations: ValuationRow[];
  liabilities: Liability[];
  stage: Stage | null;
  leaveTypes: { id: string; name: string; code: string }[];
  payrollContext: { recentIssuedPayslips: { id: string; year: number; month: number }[] };
};
export type Controls = {
  gross_minor: number;
  withholding_minor: number;
  other_collected_minor: number;
  other_outstanding_minor: number;
  loan_collected_minor: number;
  loan_outstanding_minor: number;
  cash_minor: number;
};
export type StatementLine = {
  kind: string;
  gross_minor: number;
  prior_paid_minor: number;
  prior_transferred_minor: number;
  withholding_minor: number;
  selected_minor: number;
  direction: string;
  source_id?: string;
  source_version?: string;
  approval_reference?: string;
  evidence?: {
    valuation?: {
      taxable_minor: number;
      exempt_minor: number;
      basis: {
        half_days?: number;
        served_days?: number;
        required_days?: number;
        waived_days?: number;
        unserved_days?: number;
        facts: {
          employee_name: string;
          monthly_minor?: number;
          policy: {
            definition: { divisorDays: number; rounding: string };
          };
        };
      };
    };
  };
};
export type StatementLoan = {
  loanId: string;
  loanNumber: string;
  opening: string;
  principalRecovered: string;
  interestRecovered: string;
  closing: string;
  unappliedCredit?: string;
  postingIds: string[];
};
export type Statement = {
  fnfId?: string;
  version: number;
  revision: number;
  fingerprint: string;
  valueDate: string;
  finalized: boolean;
  sources: StatementLine[];
  controls: Controls;
  employeeId?: string;
  separationId?: string;
  loanReconciliation?: StatementLoan[];
};
export type Issued = {
  statement: Statement;
  cash: { status: string; issuedMinor: number; outstandingMinor: number };
};
export type Preparation = {
  revision: number | null;
  fingerprint: string | null;
  input: unknown;
  legacyFiguresFingerprint: string | null;
  settlement: { id: string; status: string; financials: Statement | null } | null;
};

export const amount = (minor: number) => formatInr(minor / 100);
export const label = (wire: string) => wire.toLowerCase().replace(/_/g, ' ');
export const minor = (text: string) => {
  if (!/^\d+(\.\d{1,2})?$/.test(text))
    throw new Error('Enter an exact nonnegative amount with at most two decimal places.');
  const [whole, fraction = ''] = text.split('.');
  const result = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (result > 100_000_000_000_000n) throw new Error('Amount exceeds the supported range.');
  return Number(result);
};
