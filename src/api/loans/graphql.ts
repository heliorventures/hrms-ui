/* eslint-disable */
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';
export type CancelLoanFundingInput = {
  loanId: string;
  meta: LoanCommandMetaInput;
  reason: string;
};

export type DecideLoanRequestInput = {
  agreementReference?: string | null | undefined;
  decision: LoanRequestDecision;
  effectiveFrom?: string | null | undefined;
  firstDueDate?: string | null | undefined;
  meta: LoanCommandMetaInput;
  reason: string;
  requestId: string;
  stepId: string;
  terms?: unknown;
};

export type LoanCommandMetaInput = {
  expectedVersion: number;
  idempotencyKey: string;
};

export type LoanExitReviewInput = {
  decision: unknown;
  exposureFingerprint: string;
  separationFingerprint: string;
  separationId: string;
  settlementDate: string;
};

export enum LoanHistoricalPaymentKind {
  Disbursement = 'DISBURSEMENT',
  Receipt = 'RECEIPT'
}

export enum LoanRecoveryMode {
  External = 'EXTERNAL',
  Mixed = 'MIXED',
  Payroll = 'PAYROLL'
}

export enum LoanRequestDecision {
  Approve = 'APPROVE',
  Reject = 'REJECT',
  Return = 'RETURN'
}

export type PublishLoanPolicyInput = {
  currency: string;
  effectiveFrom: string;
  effectiveTo?: string | null | undefined;
  key: string;
  meta: LoanCommandMetaInput;
  minorUnits: number;
  rules: unknown;
};

export type RecordHistoricalLoanPaymentInput = {
  amount: string;
  evidenceReference: string;
  externalReference: string;
  kind: LoanHistoricalPaymentKind;
  loanId: string;
  meta: LoanCommandMetaInput;
  method: string;
  reason: string;
  reconciliationReference: string;
  resignationExceptionReason?: string | null | undefined;
  reviewFingerprint: string;
  valueDate: string;
};

export type RecordLoanPaymentInput = {
  amount: string;
  evidenceReference: string;
  externalReference: string;
  loanId: string;
  meta: LoanCommandMetaInput;
  method: string;
  resignationExceptionReason?: string | null | undefined;
  valueDate: string;
};

export type RetireLoanPolicyInput = {
  meta: LoanCommandMetaInput;
  policyId: string;
  reason: string;
};

export type ReverseLoanPostingInput = {
  loanId: string;
  meta: LoanCommandMetaInput;
  postingId: string;
  reason: string;
  reconciliationReference: string;
  reviewFingerprint?: string | null | undefined;
};

export type SaveFnfFinancialReviewInput = {
  expectedFingerprint?: string | null | undefined;
  expectedRevision?: number | null | undefined;
  input: unknown;
  separationId: string;
};

export type SetLoanDeductionInput = {
  amount: string;
  effectiveFrom: string;
  firstDueDate: string;
  loanId: string;
  meta: LoanCommandMetaInput;
  reason: string;
  recovery: LoanRecoveryMode;
};

export type SetLoanPeriodOverrideInput = {
  amount?: string | null | undefined;
  loanId: string;
  meta: LoanCommandMetaInput;
  pauseInterest: boolean;
  periodStart: string;
  reason: string;
};

export type SubmitLoanRequestInput = {
  amount: string;
  employeeId?: string | null | undefined;
  meta: LoanCommandMetaInput;
  notes?: string | null | undefined;
  policyId: string;
  preferences: unknown;
  purpose: string;
  requestId?: string | null | undefined;
};

export type WithdrawLoanRequestInput = {
  meta: LoanCommandMetaInput;
  reason: string;
  requestId: string;
};

export type LoanAccountFieldsFragment = { id: string, employeeId: string, employeeName: string, employeeCode: string, requestId: string, loanNumber: string, purpose: string, approvedPrincipal: string, currency: string, minorUnits: number, state: string, fundingState: string, version: number, principal: string, interest: string, outstanding: string, disbursed: string, repaid: string, unappliedCredit: string, terms: unknown };

export type LoanRequestFieldsFragment = { id: string, employeeId: string, employeeName: string, employeeCode: string, policyId: string, preferences: unknown, createdAt: string, requestedAmount: string, currency: string, purpose: string, employeeNotes: string | null, state: string, version: number, workflowInstanceId: string | null, currentStepId: string | null, isFinalApprovalStep: boolean, decisionReason: string | null };

export type LoanCommandFieldsFragment = { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string };

export type MyLoansQueryVariables = Exact<{
  after?: string | null | undefined;
  first: number;
}>;


export type MyLoansQuery = { myLoans: { nodes: Array<{ id: string, employeeId: string, employeeName: string, employeeCode: string, requestId: string, loanNumber: string, purpose: string, approvedPrincipal: string, currency: string, minorUnits: number, state: string, fundingState: string, version: number, principal: string, interest: string, outstanding: string, disbursed: string, repaid: string, unappliedCredit: string, terms: unknown }>, pageInfo: { endCursor: string | null, hasNextPage: boolean } } };

export type LoanAccountsQueryVariables = Exact<{
  employeeId?: string | null | undefined;
  after?: string | null | undefined;
  first: number;
  search?: string | null | undefined;
  state?: string | null | undefined;
}>;


export type LoanAccountsQuery = { loanAccounts: { nodes: Array<{ id: string, employeeId: string, employeeName: string, employeeCode: string, requestId: string, loanNumber: string, purpose: string, approvedPrincipal: string, currency: string, minorUnits: number, state: string, fundingState: string, version: number, principal: string, interest: string, outstanding: string, disbursed: string, repaid: string, unappliedCredit: string, terms: unknown }>, pageInfo: { endCursor: string | null, hasNextPage: boolean } } };

export type MyLoanRequestsQueryVariables = Exact<{
  after?: string | null | undefined;
  first: number;
}>;


export type MyLoanRequestsQuery = { myLoanRequests: { nodes: Array<{ id: string, employeeId: string, employeeName: string, employeeCode: string, policyId: string, preferences: unknown, createdAt: string, requestedAmount: string, currency: string, purpose: string, employeeNotes: string | null, state: string, version: number, workflowInstanceId: string | null, currentStepId: string | null, isFinalApprovalStep: boolean, decisionReason: string | null }>, pageInfo: { endCursor: string | null, hasNextPage: boolean } } };

export type LoanRequestQueueQueryVariables = Exact<{
  employeeId?: string | null | undefined;
  after?: string | null | undefined;
  first: number;
  search?: string | null | undefined;
  state?: string | null | undefined;
}>;


export type LoanRequestQueueQuery = { loanRequestQueue: { nodes: Array<{ id: string, employeeId: string, employeeName: string, employeeCode: string, policyId: string, preferences: unknown, createdAt: string, requestedAmount: string, currency: string, purpose: string, employeeNotes: string | null, state: string, version: number, workflowInstanceId: string | null, currentStepId: string | null, isFinalApprovalStep: boolean, decisionReason: string | null }>, pageInfo: { endCursor: string | null, hasNextPage: boolean } } };

export type LoanAccountQueryVariables = Exact<{
  id: string;
}>;


export type LoanAccountQuery = { loanAccount: { id: string, employeeId: string, employeeName: string, employeeCode: string, requestId: string, loanNumber: string, purpose: string, approvedPrincipal: string, currency: string, minorUnits: number, state: string, fundingState: string, version: number, principal: string, interest: string, outstanding: string, disbursed: string, repaid: string, unappliedCredit: string, terms: unknown } };

export type LoanPolicyQueryVariables = Exact<{
  id: string;
}>;


export type LoanPolicyQuery = { loanPolicy: { id: string, key: string, version: number, currency: string, minorUnits: number, effectiveFrom: string, effectiveTo: string | null, rules: unknown } };

export type PreviewLoanApprovalQueryVariables = Exact<{
  requestId: string;
  terms: unknown;
  effectiveFrom: string;
  firstDueDate: string;
}>;


export type PreviewLoanApprovalQuery = { previewLoanApproval: unknown };

export type LoanSchedulePreviewQueryVariables = Exact<{
  loanId: string;
  firstDueDate?: string | null | undefined;
}>;


export type LoanSchedulePreviewQuery = { loanSchedulePreview: unknown };

export type LoanStatementQueryVariables = Exact<{
  loanId: string;
  expectedVersion: number;
  after?: string | null | undefined;
  first: number;
}>;


export type LoanStatementQuery = { loanStatement: { nodes: Array<{ id: string, kind: string, sourceKind: string, sourceId: string, valueDate: string, amount: string, principalDelta: string, interestDelta: string, reversalOf: string | null }>, pageInfo: { endCursor: string | null, hasNextPage: boolean } } };

export type LoanPoliciesQueryVariables = Exact<{
  after?: string | null | undefined;
  first: number;
}>;


export type LoanPoliciesQuery = { loanPolicies: { nodes: Array<{ id: string, key: string, version: number, currency: string, minorUnits: number, effectiveFrom: string, effectiveTo: string | null, rules: unknown }>, pageInfo: { endCursor: string | null, hasNextPage: boolean } } };

export type LoanLedgerQueryVariables = Exact<{
  loanId: string;
  after?: string | null | undefined;
  first: number;
}>;


export type LoanLedgerQuery = { loanLedger: { nodes: Array<{ id: string, kind: string, sourceKind: string, sourceId: string, valueDate: string, amount: string, principalDelta: string, interestDelta: string, reversalOf: string | null }>, pageInfo: { endCursor: string | null, hasNextPage: boolean } } };

export type LoanPaymentsQueryVariables = Exact<{
  loanId: string;
  after?: string | null | undefined;
  first: number;
}>;


export type LoanPaymentsQuery = { loanPayments: { nodes: Array<{ id: string, kind: string, amount: string, valueDate: string, method: string, externalReference: string, unappliedCredit: string, resignationExceptionReason: string | null }>, pageInfo: { endCursor: string | null, hasNextPage: boolean } } };

export type LoanSchedulesQueryVariables = Exact<{
  loanId: string;
  after?: string | null | undefined;
  first: number;
}>;


export type LoanSchedulesQuery = { loanSchedules: { nodes: Array<{ id: string, version: number, effectiveFrom: string, monthlyAmount: string, recoveryMode: string, isProjection: boolean }>, pageInfo: { endCursor: string | null, hasNextPage: boolean } } };

export type PublishLoanPolicyMutationVariables = Exact<{
  input: PublishLoanPolicyInput;
}>;


export type PublishLoanPolicyMutation = { publishLoanPolicy: { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string } };

export type SubmitLoanRequestMutationVariables = Exact<{
  input: SubmitLoanRequestInput;
}>;


export type SubmitLoanRequestMutation = { submitLoanRequest: { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string } };

export type DecideLoanRequestMutationVariables = Exact<{
  input: DecideLoanRequestInput;
}>;


export type DecideLoanRequestMutation = { decideLoanRequest: { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string } };

export type WithdrawLoanRequestMutationVariables = Exact<{
  input: WithdrawLoanRequestInput;
}>;


export type WithdrawLoanRequestMutation = { withdrawLoanRequest: { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string } };

export type RecordLoanDisbursementMutationVariables = Exact<{
  input: RecordLoanPaymentInput;
}>;


export type RecordLoanDisbursementMutation = { recordLoanDisbursement: { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string } };

export type RecordLoanReceiptMutationVariables = Exact<{
  input: RecordLoanPaymentInput;
}>;


export type RecordLoanReceiptMutation = { recordLoanReceipt: { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string } };

export type SetLoanDeductionMutationVariables = Exact<{
  input: SetLoanDeductionInput;
}>;


export type SetLoanDeductionMutation = { setLoanDeduction: { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string } };

export type SetLoanPeriodOverrideMutationVariables = Exact<{
  input: SetLoanPeriodOverrideInput;
}>;


export type SetLoanPeriodOverrideMutation = { setLoanPeriodOverride: { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string } };

export type ReverseLoanPostingMutationVariables = Exact<{
  input: ReverseLoanPostingInput;
}>;


export type ReverseLoanPostingMutation = { reverseLoanPosting: { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string } };

export type PreviewLoanReversalQueryVariables = Exact<{
  loanId: string;
  postingId: string;
}>;


export type PreviewLoanReversalQuery = { previewLoanReversal: { loanId: string, postingId: string, accountVersion: number, occurrenceDate: string, postingDate: string, currency: string, currentPrincipal: string, currentInterest: string, correctedPrincipal: string, correctedInterest: string, preservedPayrollPostings: Array<string>, reviewFingerprint: string } };

export type LoanPolicyVersionsQueryVariables = Exact<{
  after?: string | null | undefined;
  first?: number | null | undefined;
}>;


export type LoanPolicyVersionsQuery = { loanPolicyVersions: { nodes: Array<{ id: string, key: string, version: number, status: string, currency: string, minorUnits: number, effectiveFrom: string, effectiveTo: string | null, rules: unknown }>, pageInfo: { endCursor: string | null, hasNextPage: boolean } } };

export type LoanApprovalWorkflowsQueryVariables = Exact<{
  after?: string | null | undefined;
  first: number;
}>;


export type LoanApprovalWorkflowsQuery = { loanApprovalWorkflows: { nodes: Array<{ id: string, name: string }>, pageInfo: { endCursor: string | null, hasNextPage: boolean } } };

export type SaveLoanRequestMutationVariables = Exact<{
  input: SubmitLoanRequestInput;
}>;


export type SaveLoanRequestMutation = { saveLoanRequest: { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string } };

export type RetireLoanPolicyMutationVariables = Exact<{
  input: RetireLoanPolicyInput;
}>;


export type RetireLoanPolicyMutation = { retireLoanPolicy: { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string } };

export type SetPayrollCyclePaymentDateMutationVariables = Exact<{
  cycleId: string | number;
  paymentDate: string;
  expectedRevision?: number | null | undefined;
}>;


export type SetPayrollCyclePaymentDateMutation = { setPayrollCyclePaymentDate: boolean };

export type PreviewLoanExitReviewQueryVariables = Exact<{
  separationId: string;
  settlementDate: string;
}>;


export type PreviewLoanExitReviewQuery = { previewLoanExitReview: { separationId: string, employeeId: string, lastWorkingDate: string, separationFingerprint: string, exposure: unknown, payrollContext: unknown } };

export type SaveLoanExitReviewMutationVariables = Exact<{
  input: LoanExitReviewInput;
}>;


export type SaveLoanExitReviewMutation = { saveLoanExitReview: { id: string, separationId: string, exposure: unknown, decision: unknown } };

export type FnfFinancialReviewQueryVariables = Exact<{
  separationId: string;
}>;


export type FnfFinancialReviewQuery = { fnfFinancialReview: { revision: number | null, fingerprint: string | null, input: unknown, legacyFiguresFingerprint: string | null, settlement: { id: string, separationId: string, status: string, leaveEncashment: string | null, gratuityAmount: string | null, bonusPayable: string | null, recoveryAmount: string | null, netPayable: string | null, financials: unknown } | null } };

export type PreviewFnfLoanExposureQueryVariables = Exact<{
  separationId: string;
  settlementDate: string;
}>;


export type PreviewFnfLoanExposureQuery = { previewFnfLoanExposure: unknown };

export type LoanFnfSettlementQueryVariables = Exact<{
  separationId: string | number;
}>;


export type LoanFnfSettlementQuery = { fnfSettlement: { id: string, separationId: string, status: string, leaveEncashment: string | null, gratuityAmount: string | null, bonusPayable: string | null, recoveryAmount: string | null, netPayable: string | null, processedAt: string | null, financials: unknown } | null };

export type FinanceFollowUpOwnersQueryVariables = Exact<{
  after?: string | null | undefined;
  first: number;
}>;


export type FinanceFollowUpOwnersQuery = { financeFollowUpOwners: { nodes: Array<{ id: string, name: string }>, pageInfo: { endCursor: string | null, hasNextPage: boolean } } };

export type SaveFnfFinancialReviewMutationVariables = Exact<{
  input: SaveFnfFinancialReviewInput;
}>;


export type SaveFnfFinancialReviewMutation = { saveFnfFinancialReview: { revision: number | null, fingerprint: string | null, input: unknown, legacyFiguresFingerprint: string | null, settlement: { id: string, separationId: string, status: string, leaveEncashment: string | null, gratuityAmount: string | null, bonusPayable: string | null, recoveryAmount: string | null, netPayable: string | null, financials: unknown } | null } };

export type FinalizeReviewedFnfMutationVariables = Exact<{
  separationId: string | number;
  expectedRevision: number;
  expectedFingerprint: string;
}>;


export type FinalizeReviewedFnfMutation = { finalizeFnfSettlement: { id: string, separationId: string, status: string, netPayable: string | null, financials: unknown } };

export type ApproveSeparationWithFinanceMutationVariables = Exact<{
  separationId: string | number;
  financeReviewId?: string | number | null | undefined;
}>;


export type ApproveSeparationWithFinanceMutation = { approveSeparation: { id: string, status: string } };

export type CancelExitFinanceApprovalMutationVariables = Exact<{
  operationId: string | number;
}>;


export type CancelExitFinanceApprovalMutation = { cancelExitApproval: boolean };

export type ExitApprovalOperationQueryVariables = Exact<{
  separationId: string | number;
}>;


export type ExitApprovalOperationQuery = { exitApprovalOperation: { id: string, reviewId: string, state: string, canResume: boolean } | null };

export type CancelLoanFundingMutationVariables = Exact<{
  input: CancelLoanFundingInput;
}>;


export type CancelLoanFundingMutation = { cancelLoanFunding: { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string } };

export type LoanFinancialReconciliationQueryVariables = Exact<{
  loanId: string;
}>;


export type LoanFinancialReconciliationQuery = { loanFinancialReconciliation: unknown };

export type ReconcileLoanFinancialsMutationVariables = Exact<{
  loanId: string;
}>;


export type ReconcileLoanFinancialsMutation = { reconcileLoanFinancials: unknown };

export type PreviewHistoricalLoanPaymentQueryVariables = Exact<{
  input: RecordLoanPaymentInput;
  kind: LoanHistoricalPaymentKind;
}>;


export type PreviewHistoricalLoanPaymentQuery = { previewHistoricalLoanPayment: unknown };

export type RecordHistoricalLoanPaymentMutationVariables = Exact<{
  input: RecordHistoricalLoanPaymentInput;
}>;


export type RecordHistoricalLoanPaymentMutation = { recordHistoricalLoanPayment: { recordId: string, loanId: string | null, employeeId: string | null, version: number, state: string, postingIds: Array<string>, unappliedCredit: string } };

export type PreviewLoanDeductionQueryVariables = Exact<{
  input: SetLoanDeductionInput;
}>;


export type PreviewLoanDeductionQuery = { previewLoanDeduction: unknown };

export type PreviewLoanPeriodOverrideQueryVariables = Exact<{
  input: SetLoanPeriodOverrideInput;
}>;


export type PreviewLoanPeriodOverrideQuery = { previewLoanPeriodOverride: unknown };

export const LoanAccountFieldsFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanAccountFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanAccount"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeName"}},{"kind":"Field","name":{"kind":"Name","value":"employeeCode"}},{"kind":"Field","name":{"kind":"Name","value":"requestId"}},{"kind":"Field","name":{"kind":"Name","value":"loanNumber"}},{"kind":"Field","name":{"kind":"Name","value":"purpose"}},{"kind":"Field","name":{"kind":"Name","value":"approvedPrincipal"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"minorUnits"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"fundingState"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"principal"}},{"kind":"Field","name":{"kind":"Name","value":"interest"}},{"kind":"Field","name":{"kind":"Name","value":"outstanding"}},{"kind":"Field","name":{"kind":"Name","value":"disbursed"}},{"kind":"Field","name":{"kind":"Name","value":"repaid"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}},{"kind":"Field","name":{"kind":"Name","value":"terms"}}]}}]} as unknown as DocumentNode<LoanAccountFieldsFragment, unknown>;
export const LoanRequestFieldsFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanRequestFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanRequest"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeName"}},{"kind":"Field","name":{"kind":"Name","value":"employeeCode"}},{"kind":"Field","name":{"kind":"Name","value":"policyId"}},{"kind":"Field","name":{"kind":"Name","value":"preferences"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"requestedAmount"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"purpose"}},{"kind":"Field","name":{"kind":"Name","value":"employeeNotes"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"workflowInstanceId"}},{"kind":"Field","name":{"kind":"Name","value":"currentStepId"}},{"kind":"Field","name":{"kind":"Name","value":"isFinalApprovalStep"}},{"kind":"Field","name":{"kind":"Name","value":"decisionReason"}}]}}]} as unknown as DocumentNode<LoanRequestFieldsFragment, unknown>;
export const LoanCommandFieldsFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanCommandFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanCommandResult"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]} as unknown as DocumentNode<LoanCommandFieldsFragment, unknown>;
export const MyLoansDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"MyLoans"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"myLoans"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanAccountFields"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"endCursor"}},{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanAccountFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanAccount"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeName"}},{"kind":"Field","name":{"kind":"Name","value":"employeeCode"}},{"kind":"Field","name":{"kind":"Name","value":"requestId"}},{"kind":"Field","name":{"kind":"Name","value":"loanNumber"}},{"kind":"Field","name":{"kind":"Name","value":"purpose"}},{"kind":"Field","name":{"kind":"Name","value":"approvedPrincipal"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"minorUnits"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"fundingState"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"principal"}},{"kind":"Field","name":{"kind":"Name","value":"interest"}},{"kind":"Field","name":{"kind":"Name","value":"outstanding"}},{"kind":"Field","name":{"kind":"Name","value":"disbursed"}},{"kind":"Field","name":{"kind":"Name","value":"repaid"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}},{"kind":"Field","name":{"kind":"Name","value":"terms"}}]}}]} as unknown as DocumentNode<MyLoansQuery, MyLoansQueryVariables>;
export const LoanAccountsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanAccounts"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"employeeId"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"state"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanAccounts"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"employeeId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"employeeId"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}},{"kind":"Argument","name":{"kind":"Name","value":"state"},"value":{"kind":"Variable","name":{"kind":"Name","value":"state"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanAccountFields"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"endCursor"}},{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanAccountFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanAccount"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeName"}},{"kind":"Field","name":{"kind":"Name","value":"employeeCode"}},{"kind":"Field","name":{"kind":"Name","value":"requestId"}},{"kind":"Field","name":{"kind":"Name","value":"loanNumber"}},{"kind":"Field","name":{"kind":"Name","value":"purpose"}},{"kind":"Field","name":{"kind":"Name","value":"approvedPrincipal"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"minorUnits"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"fundingState"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"principal"}},{"kind":"Field","name":{"kind":"Name","value":"interest"}},{"kind":"Field","name":{"kind":"Name","value":"outstanding"}},{"kind":"Field","name":{"kind":"Name","value":"disbursed"}},{"kind":"Field","name":{"kind":"Name","value":"repaid"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}},{"kind":"Field","name":{"kind":"Name","value":"terms"}}]}}]} as unknown as DocumentNode<LoanAccountsQuery, LoanAccountsQueryVariables>;
export const MyLoanRequestsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"MyLoanRequests"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"myLoanRequests"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanRequestFields"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"endCursor"}},{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanRequestFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanRequest"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeName"}},{"kind":"Field","name":{"kind":"Name","value":"employeeCode"}},{"kind":"Field","name":{"kind":"Name","value":"policyId"}},{"kind":"Field","name":{"kind":"Name","value":"preferences"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"requestedAmount"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"purpose"}},{"kind":"Field","name":{"kind":"Name","value":"employeeNotes"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"workflowInstanceId"}},{"kind":"Field","name":{"kind":"Name","value":"currentStepId"}},{"kind":"Field","name":{"kind":"Name","value":"isFinalApprovalStep"}},{"kind":"Field","name":{"kind":"Name","value":"decisionReason"}}]}}]} as unknown as DocumentNode<MyLoanRequestsQuery, MyLoanRequestsQueryVariables>;
export const LoanRequestQueueDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanRequestQueue"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"employeeId"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"search"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"state"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanRequestQueue"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"employeeId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"employeeId"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}},{"kind":"Argument","name":{"kind":"Name","value":"search"},"value":{"kind":"Variable","name":{"kind":"Name","value":"search"}}},{"kind":"Argument","name":{"kind":"Name","value":"state"},"value":{"kind":"Variable","name":{"kind":"Name","value":"state"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanRequestFields"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"endCursor"}},{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanRequestFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanRequest"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeName"}},{"kind":"Field","name":{"kind":"Name","value":"employeeCode"}},{"kind":"Field","name":{"kind":"Name","value":"policyId"}},{"kind":"Field","name":{"kind":"Name","value":"preferences"}},{"kind":"Field","name":{"kind":"Name","value":"createdAt"}},{"kind":"Field","name":{"kind":"Name","value":"requestedAmount"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"purpose"}},{"kind":"Field","name":{"kind":"Name","value":"employeeNotes"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"workflowInstanceId"}},{"kind":"Field","name":{"kind":"Name","value":"currentStepId"}},{"kind":"Field","name":{"kind":"Name","value":"isFinalApprovalStep"}},{"kind":"Field","name":{"kind":"Name","value":"decisionReason"}}]}}]} as unknown as DocumentNode<LoanRequestQueueQuery, LoanRequestQueueQueryVariables>;
export const LoanAccountDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanAccount"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanAccount"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanAccountFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanAccountFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanAccount"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeName"}},{"kind":"Field","name":{"kind":"Name","value":"employeeCode"}},{"kind":"Field","name":{"kind":"Name","value":"requestId"}},{"kind":"Field","name":{"kind":"Name","value":"loanNumber"}},{"kind":"Field","name":{"kind":"Name","value":"purpose"}},{"kind":"Field","name":{"kind":"Name","value":"approvedPrincipal"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"minorUnits"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"fundingState"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"principal"}},{"kind":"Field","name":{"kind":"Name","value":"interest"}},{"kind":"Field","name":{"kind":"Name","value":"outstanding"}},{"kind":"Field","name":{"kind":"Name","value":"disbursed"}},{"kind":"Field","name":{"kind":"Name","value":"repaid"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}},{"kind":"Field","name":{"kind":"Name","value":"terms"}}]}}]} as unknown as DocumentNode<LoanAccountQuery, LoanAccountQueryVariables>;
export const LoanPolicyDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanPolicy"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanPolicy"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"key"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"minorUnits"}},{"kind":"Field","name":{"kind":"Name","value":"effectiveFrom"}},{"kind":"Field","name":{"kind":"Name","value":"effectiveTo"}},{"kind":"Field","name":{"kind":"Name","value":"rules"}}]}}]}}]} as unknown as DocumentNode<LoanPolicyQuery, LoanPolicyQueryVariables>;
export const PreviewLoanApprovalDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"PreviewLoanApproval"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"requestId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"terms"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"JSON"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"effectiveFrom"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"NaiveDate"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"firstDueDate"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"NaiveDate"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"previewLoanApproval"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"requestId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"requestId"}}},{"kind":"Argument","name":{"kind":"Name","value":"terms"},"value":{"kind":"Variable","name":{"kind":"Name","value":"terms"}}},{"kind":"Argument","name":{"kind":"Name","value":"effectiveFrom"},"value":{"kind":"Variable","name":{"kind":"Name","value":"effectiveFrom"}}},{"kind":"Argument","name":{"kind":"Name","value":"firstDueDate"},"value":{"kind":"Variable","name":{"kind":"Name","value":"firstDueDate"}}}]}]}}]} as unknown as DocumentNode<PreviewLoanApprovalQuery, PreviewLoanApprovalQueryVariables>;
export const LoanSchedulePreviewDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanSchedulePreview"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"firstDueDate"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"NaiveDate"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanSchedulePreview"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"loanId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}}},{"kind":"Argument","name":{"kind":"Name","value":"firstDueDate"},"value":{"kind":"Variable","name":{"kind":"Name","value":"firstDueDate"}}}]}]}}]} as unknown as DocumentNode<LoanSchedulePreviewQuery, LoanSchedulePreviewQueryVariables>;
export const LoanStatementDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanStatement"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"expectedVersion"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanStatement"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"loanId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}}},{"kind":"Argument","name":{"kind":"Name","value":"expectedVersion"},"value":{"kind":"Variable","name":{"kind":"Name","value":"expectedVersion"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"sourceKind"}},{"kind":"Field","name":{"kind":"Name","value":"sourceId"}},{"kind":"Field","name":{"kind":"Name","value":"valueDate"}},{"kind":"Field","name":{"kind":"Name","value":"amount"}},{"kind":"Field","name":{"kind":"Name","value":"principalDelta"}},{"kind":"Field","name":{"kind":"Name","value":"interestDelta"}},{"kind":"Field","name":{"kind":"Name","value":"reversalOf"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"endCursor"}},{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}}]} as unknown as DocumentNode<LoanStatementQuery, LoanStatementQueryVariables>;
export const LoanPoliciesDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanPolicies"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanPolicies"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"key"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"minorUnits"}},{"kind":"Field","name":{"kind":"Name","value":"effectiveFrom"}},{"kind":"Field","name":{"kind":"Name","value":"effectiveTo"}},{"kind":"Field","name":{"kind":"Name","value":"rules"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"endCursor"}},{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}}]} as unknown as DocumentNode<LoanPoliciesQuery, LoanPoliciesQueryVariables>;
export const LoanLedgerDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanLedger"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanLedger"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"loanId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"sourceKind"}},{"kind":"Field","name":{"kind":"Name","value":"sourceId"}},{"kind":"Field","name":{"kind":"Name","value":"valueDate"}},{"kind":"Field","name":{"kind":"Name","value":"amount"}},{"kind":"Field","name":{"kind":"Name","value":"principalDelta"}},{"kind":"Field","name":{"kind":"Name","value":"interestDelta"}},{"kind":"Field","name":{"kind":"Name","value":"reversalOf"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"endCursor"}},{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}}]} as unknown as DocumentNode<LoanLedgerQuery, LoanLedgerQueryVariables>;
export const LoanPaymentsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanPayments"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanPayments"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"loanId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"kind"}},{"kind":"Field","name":{"kind":"Name","value":"amount"}},{"kind":"Field","name":{"kind":"Name","value":"valueDate"}},{"kind":"Field","name":{"kind":"Name","value":"method"}},{"kind":"Field","name":{"kind":"Name","value":"externalReference"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}},{"kind":"Field","name":{"kind":"Name","value":"resignationExceptionReason"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"endCursor"}},{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}}]} as unknown as DocumentNode<LoanPaymentsQuery, LoanPaymentsQueryVariables>;
export const LoanSchedulesDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanSchedules"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanSchedules"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"loanId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}}},{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"effectiveFrom"}},{"kind":"Field","name":{"kind":"Name","value":"monthlyAmount"}},{"kind":"Field","name":{"kind":"Name","value":"recoveryMode"}},{"kind":"Field","name":{"kind":"Name","value":"isProjection"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"endCursor"}},{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}}]} as unknown as DocumentNode<LoanSchedulesQuery, LoanSchedulesQueryVariables>;
export const PublishLoanPolicyDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"PublishLoanPolicy"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"PublishLoanPolicyInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"publishLoanPolicy"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanCommandFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanCommandFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanCommandResult"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]} as unknown as DocumentNode<PublishLoanPolicyMutation, PublishLoanPolicyMutationVariables>;
export const SubmitLoanRequestDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SubmitLoanRequest"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SubmitLoanRequestInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"submitLoanRequest"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanCommandFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanCommandFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanCommandResult"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]} as unknown as DocumentNode<SubmitLoanRequestMutation, SubmitLoanRequestMutationVariables>;
export const DecideLoanRequestDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"DecideLoanRequest"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"DecideLoanRequestInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"decideLoanRequest"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanCommandFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanCommandFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanCommandResult"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]} as unknown as DocumentNode<DecideLoanRequestMutation, DecideLoanRequestMutationVariables>;
export const WithdrawLoanRequestDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"WithdrawLoanRequest"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"WithdrawLoanRequestInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"withdrawLoanRequest"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanCommandFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanCommandFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanCommandResult"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]} as unknown as DocumentNode<WithdrawLoanRequestMutation, WithdrawLoanRequestMutationVariables>;
export const RecordLoanDisbursementDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"RecordLoanDisbursement"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"RecordLoanPaymentInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordLoanDisbursement"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanCommandFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanCommandFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanCommandResult"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]} as unknown as DocumentNode<RecordLoanDisbursementMutation, RecordLoanDisbursementMutationVariables>;
export const RecordLoanReceiptDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"RecordLoanReceipt"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"RecordLoanPaymentInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordLoanReceipt"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanCommandFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanCommandFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanCommandResult"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]} as unknown as DocumentNode<RecordLoanReceiptMutation, RecordLoanReceiptMutationVariables>;
export const SetLoanDeductionDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SetLoanDeduction"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SetLoanDeductionInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"setLoanDeduction"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanCommandFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanCommandFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanCommandResult"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]} as unknown as DocumentNode<SetLoanDeductionMutation, SetLoanDeductionMutationVariables>;
export const SetLoanPeriodOverrideDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SetLoanPeriodOverride"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SetLoanPeriodOverrideInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"setLoanPeriodOverride"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanCommandFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanCommandFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanCommandResult"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]} as unknown as DocumentNode<SetLoanPeriodOverrideMutation, SetLoanPeriodOverrideMutationVariables>;
export const ReverseLoanPostingDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"ReverseLoanPosting"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ReverseLoanPostingInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"reverseLoanPosting"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"LoanCommandFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"LoanCommandFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"LoanCommandResult"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]} as unknown as DocumentNode<ReverseLoanPostingMutation, ReverseLoanPostingMutationVariables>;
export const PreviewLoanReversalDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"PreviewLoanReversal"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"postingId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"previewLoanReversal"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"loanId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}}},{"kind":"Argument","name":{"kind":"Name","value":"postingId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"postingId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"postingId"}},{"kind":"Field","name":{"kind":"Name","value":"accountVersion"}},{"kind":"Field","name":{"kind":"Name","value":"occurrenceDate"}},{"kind":"Field","name":{"kind":"Name","value":"postingDate"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"currentPrincipal"}},{"kind":"Field","name":{"kind":"Name","value":"currentInterest"}},{"kind":"Field","name":{"kind":"Name","value":"correctedPrincipal"}},{"kind":"Field","name":{"kind":"Name","value":"correctedInterest"}},{"kind":"Field","name":{"kind":"Name","value":"preservedPayrollPostings"}},{"kind":"Field","name":{"kind":"Name","value":"reviewFingerprint"}}]}}]}}]} as unknown as DocumentNode<PreviewLoanReversalQuery, PreviewLoanReversalQueryVariables>;
export const LoanPolicyVersionsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanPolicyVersions"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanPolicyVersions"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"key"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"currency"}},{"kind":"Field","name":{"kind":"Name","value":"minorUnits"}},{"kind":"Field","name":{"kind":"Name","value":"effectiveFrom"}},{"kind":"Field","name":{"kind":"Name","value":"effectiveTo"}},{"kind":"Field","name":{"kind":"Name","value":"rules"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"endCursor"}},{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}}]} as unknown as DocumentNode<LoanPolicyVersionsQuery, LoanPolicyVersionsQueryVariables>;
export const LoanApprovalWorkflowsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanApprovalWorkflows"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanApprovalWorkflows"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"endCursor"}},{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}}]} as unknown as DocumentNode<LoanApprovalWorkflowsQuery, LoanApprovalWorkflowsQueryVariables>;
export const SaveLoanRequestDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SaveLoanRequest"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SubmitLoanRequestInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"saveLoanRequest"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]}}]} as unknown as DocumentNode<SaveLoanRequestMutation, SaveLoanRequestMutationVariables>;
export const RetireLoanPolicyDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"RetireLoanPolicy"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"RetireLoanPolicyInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"retireLoanPolicy"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]}}]} as unknown as DocumentNode<RetireLoanPolicyMutation, RetireLoanPolicyMutationVariables>;
export const SetPayrollCyclePaymentDateDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SetPayrollCyclePaymentDate"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"cycleId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"paymentDate"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"NaiveDate"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"expectedRevision"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"setPayrollCyclePaymentDate"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"cycleId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"cycleId"}}},{"kind":"Argument","name":{"kind":"Name","value":"paymentDate"},"value":{"kind":"Variable","name":{"kind":"Name","value":"paymentDate"}}},{"kind":"Argument","name":{"kind":"Name","value":"expectedRevision"},"value":{"kind":"Variable","name":{"kind":"Name","value":"expectedRevision"}}}]}]}}]} as unknown as DocumentNode<SetPayrollCyclePaymentDateMutation, SetPayrollCyclePaymentDateMutationVariables>;
export const PreviewLoanExitReviewDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"PreviewLoanExitReview"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"settlementDate"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"NaiveDate"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"previewLoanExitReview"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"separationId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}}},{"kind":"Argument","name":{"kind":"Name","value":"settlementDate"},"value":{"kind":"Variable","name":{"kind":"Name","value":"settlementDate"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"separationId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"lastWorkingDate"}},{"kind":"Field","name":{"kind":"Name","value":"separationFingerprint"}},{"kind":"Field","name":{"kind":"Name","value":"exposure"}},{"kind":"Field","name":{"kind":"Name","value":"payrollContext"}}]}}]}}]} as unknown as DocumentNode<PreviewLoanExitReviewQuery, PreviewLoanExitReviewQueryVariables>;
export const SaveLoanExitReviewDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SaveLoanExitReview"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"LoanExitReviewInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"saveLoanExitReview"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"separationId"}},{"kind":"Field","name":{"kind":"Name","value":"exposure"}},{"kind":"Field","name":{"kind":"Name","value":"decision"}}]}}]}}]} as unknown as DocumentNode<SaveLoanExitReviewMutation, SaveLoanExitReviewMutationVariables>;
export const FnfFinancialReviewDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"FnfFinancialReview"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"fnfFinancialReview"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"separationId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"revision"}},{"kind":"Field","name":{"kind":"Name","value":"fingerprint"}},{"kind":"Field","name":{"kind":"Name","value":"input"}},{"kind":"Field","name":{"kind":"Name","value":"legacyFiguresFingerprint"}},{"kind":"Field","name":{"kind":"Name","value":"settlement"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"separationId"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"leaveEncashment"}},{"kind":"Field","name":{"kind":"Name","value":"gratuityAmount"}},{"kind":"Field","name":{"kind":"Name","value":"bonusPayable"}},{"kind":"Field","name":{"kind":"Name","value":"recoveryAmount"}},{"kind":"Field","name":{"kind":"Name","value":"netPayable"}},{"kind":"Field","name":{"kind":"Name","value":"financials"}}]}}]}}]}}]} as unknown as DocumentNode<FnfFinancialReviewQuery, FnfFinancialReviewQueryVariables>;
export const PreviewFnfLoanExposureDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"PreviewFnfLoanExposure"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"settlementDate"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"NaiveDate"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"previewFnfLoanExposure"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"separationId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}}},{"kind":"Argument","name":{"kind":"Name","value":"settlementDate"},"value":{"kind":"Variable","name":{"kind":"Name","value":"settlementDate"}}}]}]}}]} as unknown as DocumentNode<PreviewFnfLoanExposureQuery, PreviewFnfLoanExposureQueryVariables>;
export const LoanFnfSettlementDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanFnfSettlement"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"fnfSettlement"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"separationId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"separationId"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"leaveEncashment"}},{"kind":"Field","name":{"kind":"Name","value":"gratuityAmount"}},{"kind":"Field","name":{"kind":"Name","value":"bonusPayable"}},{"kind":"Field","name":{"kind":"Name","value":"recoveryAmount"}},{"kind":"Field","name":{"kind":"Name","value":"netPayable"}},{"kind":"Field","name":{"kind":"Name","value":"processedAt"}},{"kind":"Field","name":{"kind":"Name","value":"financials"}}]}}]}}]} as unknown as DocumentNode<LoanFnfSettlementQuery, LoanFnfSettlementQueryVariables>;
export const FinanceFollowUpOwnersDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"FinanceFollowUpOwners"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"after"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"first"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"financeFollowUpOwners"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"after"},"value":{"kind":"Variable","name":{"kind":"Name","value":"after"}}},{"kind":"Argument","name":{"kind":"Name","value":"first"},"value":{"kind":"Variable","name":{"kind":"Name","value":"first"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"nodes"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"name"}}]}},{"kind":"Field","name":{"kind":"Name","value":"pageInfo"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"endCursor"}},{"kind":"Field","name":{"kind":"Name","value":"hasNextPage"}}]}}]}}]}}]} as unknown as DocumentNode<FinanceFollowUpOwnersQuery, FinanceFollowUpOwnersQueryVariables>;
export const SaveFnfFinancialReviewDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SaveFnfFinancialReview"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SaveFnfFinancialReviewInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"saveFnfFinancialReview"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"revision"}},{"kind":"Field","name":{"kind":"Name","value":"fingerprint"}},{"kind":"Field","name":{"kind":"Name","value":"input"}},{"kind":"Field","name":{"kind":"Name","value":"legacyFiguresFingerprint"}},{"kind":"Field","name":{"kind":"Name","value":"settlement"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"separationId"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"leaveEncashment"}},{"kind":"Field","name":{"kind":"Name","value":"gratuityAmount"}},{"kind":"Field","name":{"kind":"Name","value":"bonusPayable"}},{"kind":"Field","name":{"kind":"Name","value":"recoveryAmount"}},{"kind":"Field","name":{"kind":"Name","value":"netPayable"}},{"kind":"Field","name":{"kind":"Name","value":"financials"}}]}}]}}]}}]} as unknown as DocumentNode<SaveFnfFinancialReviewMutation, SaveFnfFinancialReviewMutationVariables>;
export const FinalizeReviewedFnfDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"FinalizeReviewedFnf"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"expectedRevision"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"expectedFingerprint"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"finalizeFnfSettlement"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"separationId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}}},{"kind":"Argument","name":{"kind":"Name","value":"expectedRevision"},"value":{"kind":"Variable","name":{"kind":"Name","value":"expectedRevision"}}},{"kind":"Argument","name":{"kind":"Name","value":"expectedFingerprint"},"value":{"kind":"Variable","name":{"kind":"Name","value":"expectedFingerprint"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"separationId"}},{"kind":"Field","name":{"kind":"Name","value":"status"}},{"kind":"Field","name":{"kind":"Name","value":"netPayable"}},{"kind":"Field","name":{"kind":"Name","value":"financials"}}]}}]}}]} as unknown as DocumentNode<FinalizeReviewedFnfMutation, FinalizeReviewedFnfMutationVariables>;
export const ApproveSeparationWithFinanceDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"ApproveSeparationWithFinance"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"financeReviewId"}},"type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"approveSeparation"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"separationId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}}},{"kind":"Argument","name":{"kind":"Name","value":"financeReviewId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"financeReviewId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"status"}}]}}]}}]} as unknown as DocumentNode<ApproveSeparationWithFinanceMutation, ApproveSeparationWithFinanceMutationVariables>;
export const CancelExitFinanceApprovalDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CancelExitFinanceApproval"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"operationId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"cancelExitApproval"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"operationId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"operationId"}}}]}]}}]} as unknown as DocumentNode<CancelExitFinanceApprovalMutation, CancelExitFinanceApprovalMutationVariables>;
export const ExitApprovalOperationDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"ExitApprovalOperation"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"ID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"exitApprovalOperation"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"separationId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"separationId"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"reviewId"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"canResume"}}]}}]}}]} as unknown as DocumentNode<ExitApprovalOperationQuery, ExitApprovalOperationQueryVariables>;
export const CancelLoanFundingDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"CancelLoanFunding"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"CancelLoanFundingInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"cancelLoanFunding"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]}}]} as unknown as DocumentNode<CancelLoanFundingMutation, CancelLoanFundingMutationVariables>;
export const LoanFinancialReconciliationDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"LoanFinancialReconciliation"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"loanFinancialReconciliation"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"loanId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}}}]}]}}]} as unknown as DocumentNode<LoanFinancialReconciliationQuery, LoanFinancialReconciliationQueryVariables>;
export const ReconcileLoanFinancialsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"ReconcileLoanFinancials"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"String"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"reconcileLoanFinancials"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"loanId"},"value":{"kind":"Variable","name":{"kind":"Name","value":"loanId"}}}]}]}}]} as unknown as DocumentNode<ReconcileLoanFinancialsMutation, ReconcileLoanFinancialsMutationVariables>;
export const PreviewHistoricalLoanPaymentDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"PreviewHistoricalLoanPayment"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"RecordLoanPaymentInput"}}}},{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"kind"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"LoanHistoricalPaymentKind"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"previewHistoricalLoanPayment"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}},{"kind":"Argument","name":{"kind":"Name","value":"kind"},"value":{"kind":"Variable","name":{"kind":"Name","value":"kind"}}}]}]}}]} as unknown as DocumentNode<PreviewHistoricalLoanPaymentQuery, PreviewHistoricalLoanPaymentQueryVariables>;
export const RecordHistoricalLoanPaymentDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"RecordHistoricalLoanPayment"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"RecordHistoricalLoanPaymentInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordHistoricalLoanPayment"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"recordId"}},{"kind":"Field","name":{"kind":"Name","value":"loanId"}},{"kind":"Field","name":{"kind":"Name","value":"employeeId"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"postingIds"}},{"kind":"Field","name":{"kind":"Name","value":"unappliedCredit"}}]}}]}}]} as unknown as DocumentNode<RecordHistoricalLoanPaymentMutation, RecordHistoricalLoanPaymentMutationVariables>;
export const PreviewLoanDeductionDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"PreviewLoanDeduction"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SetLoanDeductionInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"previewLoanDeduction"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}]}]}}]} as unknown as DocumentNode<PreviewLoanDeductionQuery, PreviewLoanDeductionQueryVariables>;
export const PreviewLoanPeriodOverrideDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"PreviewLoanPeriodOverride"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SetLoanPeriodOverrideInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"previewLoanPeriodOverride"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}]}]}}]} as unknown as DocumentNode<PreviewLoanPeriodOverrideQuery, PreviewLoanPeriodOverrideQueryVariables>;