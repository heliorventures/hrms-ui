import { exitDecision } from '../../loans/exitDecisionForm';
import type { LoanValues } from '../../loans/loanForm';

import type { CaseData, ClaimForms } from './fnfCaseApi';
import { minor } from './fnfModel';

export const statementInput = (
  data: CaseData,
  separationId: string,
  date: string,
  selected: string[],
  values: LoanValues,
  claims: ClaimForms
) => {
  const valuations = data.candidates.valuations.filter((row) =>
    selected.includes(row.valuation.id)
  );
  const liabilities = data.candidates.liabilities.filter((row) => selected.includes(row.id));
  return {
    separationId,
    expectedRevision: data.review.revision,
    expectedFingerprint: data.review.fingerprint,
    input: {
      separationId,
      valueDate: date,
      currency: { code: 'INR', minorUnits: 2 },
      exitReviewId: null,
      financialApprovalReference: values.reason,
      sources: [],
      loanDecision: exitDecision(data.exposure, values, false),
      legacyReview: data.review.legacyFiguresFingerprint
        ? {
            originalFiguresFingerprint: data.review.legacyFiguresFingerprint,
            reason: values.legacyReason,
            classifyAsOtherRecoveries: false,
          }
        : null,
      authoritative: {
        version: 2,
        valuationIds: valuations.map((row) => row.valuation.id),
        liabilityIds: liabilities.map((row) => row.id),
        claimAssessments: liabilities
          .filter((row) => row.source_kind === 'EXPENSE_ACTUAL')
          .map((row) => ({
            liabilityId: row.id,
            withholdingMinor: minor(claims[row.id]?.amount ?? ''),
            assessmentReference: claims[row.id]?.reference,
          })),
        reason: values.reason,
      },
    },
  };
};
