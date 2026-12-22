import type { ExpenseSubmissionHintsQuery } from '../../api/graphql/graphql';

export interface ExpenseCategoryRow {
  id: string;
  name: string;
  code: string;
  maxAmountPerClaim?: string | null;
}

export interface ExpenseRow {
  hasSupportingFile?: boolean;
  id: string;
  employeeId: string;
  expenseCategoryId: string;
  travelRequestId?: string | null;
  workflowInstanceId?: string | null;
  amount: string;
  currency: string;
  expenseDate: string;
  title: string;
  status: string;
  pendingApprovalStage?: string | null;
  pendingApprovalStepId?: string | null;
  viewerMayApprove: boolean;
  submittedAt: string;
  approvedAmount?: string | null;
  paymentStatus?: string | null;
  paidAt?: string | null;
  paymentReference?: string | null;
  settlementSummary?: {
    registered?: boolean;
    outstanding_minor?: number;
    available_minor?: number;
    transferred_minor?: number;
    direct_paid_minor?: number;
    generated_payables?: { kind: string; allocated_minor: number }[];
  } | null;
  receiptFileStorageId?: string | null;
}

export interface TravelRequestRow {
  hasSupportingFile?: boolean;
  supportingFileStorageId?: string | null;
  id: string;
  employeeId: string;
  originLocation?: string | null;
  destinationLocation?: string | null;
  fromDate: string;
  toDate: string;
  purpose: string;
  estimatedAmount?: string | null;
  currency: string;
  status: string;
  pendingApprovalStage?: string | null;
  pendingApprovalStepId?: string | null;
  viewerMayApprove: boolean;
  rejectionReason?: string | null;
  approvedBy?: string | null;
  rejectedBy?: string | null;
  submittedAt: string;
  workflowInstanceId?: string | null;
}

export interface ExpenseBoardData {
  expenseCategories?: ExpenseCategoryRow[];
  expenses?: ExpenseRow[];
  travelRequests?: TravelRequestRow[];
  employeeLabels?: Record<string, string>;
}

export type ExpenseNotice = {
  variant: 'error' | 'info' | 'success' | 'warning';
  message: string;
};

export type RejectTarget =
  | { kind: 'expense'; id: string; expectedWorkflowStepId: string }
  | { kind: 'travel'; id: string; expectedWorkflowStepId: string };

export type ApproveExpenseTarget = {
  id: string;
  expectedWorkflowStepId: string;
  claimAmount: string;
  currency: string;
  draftApprove: string;
};

export type ExpenseSubmissionHints = ExpenseSubmissionHintsQuery['expenseSubmissionHints'];

export interface SubmitExpenseInput {
  expenseCategoryId: string;
  amount: string;
  currency: string;
  expenseDate: string;
  title: string;
  travelRequestId?: string;
  receiptFileStorageId?: string;
}
