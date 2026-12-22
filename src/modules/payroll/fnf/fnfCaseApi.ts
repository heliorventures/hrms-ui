import type { GraphQLClient } from 'graphql-request';

import {
  FnfIssuedStatementDocument,
  FnfSourceCandidatesDocument,
  FnfWorkspaceReviewDocument,
} from '../../../api/graphql/graphql';
import { decisionValues } from '../../loans/exitDecisionForm';
import { exitExposure, type ExitExposure, type FinanceOwner } from '../../loans/exitFinanceModel';

import { loadFinanceOwners } from './financeOwnerPages';
import type { Candidates, Issued, Preparation } from './fnfModel';

export type CaseData = {
  candidates: Candidates;
  review: Preparation;
  issued: Issued | null;
  exposure: ExitExposure;
  owners: FinanceOwner[];
};
export type ClaimForm = { amount: string; reference: string };
export type ClaimForms = Partial<Record<string, ClaimForm>>;
type StoredInput = {
  loanDecision?: unknown;
  authoritative?: {
    valuationIds: string[];
    liabilityIds: string[];
    claimAssessments: {
      liabilityId: string;
      withholdingMinor: number;
      assessmentReference: string;
    }[];
  };
};

export const loadCase = async (
  client: GraphQLClient,
  separationId: string,
  date: string
): Promise<CaseData> => {
  const [candidate, review, issued, owners] = await Promise.all([
    client.request<{ fnfSourceCandidates: Candidates }>(FnfSourceCandidatesDocument, {
      separationId,
    }),
    client.request<{
      fnfFinancialReview: Preparation;
      previewFnfLoanExposure: { exposure: unknown };
    }>(FnfWorkspaceReviewDocument, { separationId, date }),
    client.request<{ fnfStatement: Issued | null }>(FnfIssuedStatementDocument, { separationId }),
    loadFinanceOwners(client),
  ]);
  return {
    candidates: candidate.fnfSourceCandidates,
    review: review.fnfFinancialReview,
    issued: issued.fnfStatement,
    exposure: exitExposure(review.previewFnfLoanExposure.exposure),
    owners,
  };
};
export const caseForm = (review: Preparation) => {
  const input = review.input as StoredInput | null;
  return {
    values: { reason: '', legacyReason: '', ...decisionValues(input?.loanDecision) },
    selected: [
      ...(input?.authoritative?.valuationIds ?? []),
      ...(input?.authoritative?.liabilityIds ?? []),
    ],
    claims: Object.fromEntries(
      (input?.authoritative?.claimAssessments ?? []).map((claim) => [
        claim.liabilityId,
        { amount: (claim.withholdingMinor / 100).toFixed(2), reference: claim.assessmentReference },
      ])
    ) as ClaimForms,
  };
};
