import { useMemo, useState } from 'react';

import { PERMISSIONS } from '../../auth/permissions';
import { authorizationStateKey, createPermissionService } from '../../auth/permissionService';
import PageInformation from '../../components/common/PageInformation';
import PageTabs, { PageTabPanel } from '../../components/common/PageTabs';
import { useAuth } from '../../contexts/AuthContext';
import { usePageTabs } from '../../hooks/usePageTabs';

import ApproveExpenseModal from './components/ApproveExpenseModal';
import ExpenseCategoryGrid from './components/ExpenseCategoryGrid';
import ExpenseClaimsTable from './components/ExpenseClaimsTable';
import { ExpenseTaxReview } from './components/ExpenseTaxReview';
import ExpenseNotice from './components/ExpenseNotice';
import ExpensesHeader from './components/ExpensesHeader';
import PaymentReferenceModal from './components/PaymentReferenceModal';
import RejectReasonModal from './components/RejectReasonModal';
import SubmitExpenseModal from './components/SubmitExpenseModal';
import SubmitTravelModal from './components/SubmitTravelModal';
import TravelRequestsTable from './components/TravelRequestsTable';
import { useExpenseActions } from './hooks/useExpenseActions';
import { useExpensesBoard } from './hooks/useExpensesBoard';
import type { ExpenseRow } from './types';

const ExpensesPage = () => {
  const { clientSession } = useAuth();
  const [submitOpen, setSubmitOpen] = useState(false);
  const [travelOpen, setTravelOpen] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState<ExpenseRow | null>(null);
  const permissions = useMemo(() => createPermissionService(clientSession), [clientSession]);
  const ownerKey = authorizationStateKey(clientSession);
  const canReadEmployees = permissions.canScopedPermission(PERMISSIONS.employeeRead, [
    'TEAM',
    'DEPARTMENT',
    'ALL',
  ]);
  const canSubmitExpense = permissions.canCapability('action.expense.submit');
  const canSubmitTravel = permissions.canCapability('action.travel.submit');
  const canApproveExpense = permissions.canCapability('action.expense.approve');
  const canApproveTravel = permissions.canCapability('action.travel.approve');
  const canManageExpense = permissions.canCapability('action.expense.manage');
  const canMarkPayment = permissions.canCapability('action.expense.pay');
  const canTaxReview = permissions.canScopedPermission(PERMISSIONS.expenseTaxReview, ['ALL']);
  const canTaxConfigure = permissions.canScopedPermission(PERMISSIONS.expenseTaxConfigure, ['ALL']);
  const canAccessExpenses =
    permissions.canScopedPermission(PERMISSIONS.expenseRead) ||
    canSubmitExpense ||
    canApproveExpense ||
    canManageExpense ||
    canMarkPayment;
  const canAccessTravel =
    permissions.canScopedPermission(PERMISSIONS.travelRead) ||
    canSubmitTravel ||
    canApproveTravel ||
    permissions.canCapability('action.travel.manage');
  const {
    client,
    data,
    loadSubmissionHints,
    loading,
    notice,
    refresh,
    setNotice,
    submissionHints,
  } = useExpensesBoard({
    canReadEmployees,
    canReadExpenses: canAccessExpenses,
    canReadTravel: canAccessTravel,
    canSubmitExpenses: canSubmitExpense,
    ownerKey,
  });

  const actions = useExpenseActions({
    canApproveExpense,
    canApproveTravel,
    canMarkExpensePaid: canMarkPayment,
    canSubmitExpense,
    client,
    ownerKey,
    refresh,
    setNotice,
  });

  const categories = data?.expenseCategories ?? [];
  const expenses = data?.expenses ?? [];
  const travelRequests = data?.travelRequests ?? [];
  const employeeLabels = data?.employeeLabels ?? {};
  const travelRequestLabels = useMemo(() => {
    const labels: Record<string, string> = {};
    for (const row of travelRequests) {
      const route = [row.originLocation, row.destinationLocation].filter(Boolean).join(' -> ');
      labels[row.id] = `${route || row.purpose} (${row.fromDate})`;
    }
    return labels;
  }, [travelRequests]);

  const tabs = [
    ...(canAccessExpenses ? [{ id: 'expenses', label: 'Expense Claims' }] : []),
    ...(canAccessTravel ? [{ id: 'travel', label: 'Travel Requests' }] : []),
  ];
  const { tab, setTab } = usePageTabs(tabs);

  if (!canAccessExpenses && !canAccessTravel && !canTaxReview && !canTaxConfigure) return null;

  return (
    <div className="space-y-4">
      {(canTaxReview || canTaxConfigure) && <ExpenseTaxReview key={ownerKey} canReview={canTaxReview} canConfigure={canTaxConfigure} />}
      <div data-tour-anchor="expenses.sections">
        <PageTabs tabs={tabs} value={tab} onValueChange={setTab} />
      </div>
      <ExpensesHeader
        canManageExpense={canManageExpense && tab === 'expenses'}
        canSubmitExpense={canSubmitExpense && tab === 'expenses'}
        canSubmitTravel={canSubmitTravel && tab === 'travel'}
        onOpenExpense={() => setSubmitOpen(true)}
        onOpenTravel={() => setTravelOpen(true)}
      />

      <ExpenseNotice notice={notice} onDismiss={() => setNotice(null)} />

      {canApproveExpense || canApproveTravel ? (
        <RejectReasonModal
          isOpen={actions.rejectTarget !== null}
          title={
            actions.rejectTarget?.kind === 'travel'
              ? 'Reject travel request'
              : 'Reject expense claim'
          }
          onClose={() => actions.setRejectTarget(null)}
          onConfirm={actions.rejectFromModal}
        />
      ) : null}

      {canApproveExpense ? (
        <ApproveExpenseModal
          busy={Boolean(actions.busyKey)}
          error={actions.approveError}
          target={actions.approveTarget}
          onCancel={() => {
            if (actions.busyKey) return;
            actions.setApproveError(null);
            actions.setApproveTarget(null);
          }}
          onChange={actions.setApproveTarget}
          onConfirm={() => void actions.approveExpense()}
        />
      ) : null}

      {canMarkPayment ? (
        <PaymentReferenceModal
          busy={Boolean(actions.busyKey)}
          target={paymentTarget}
          onCancel={() => {
            if (actions.busyKey) return;
            setPaymentTarget(null);
          }}
          onConfirm={(paymentReference, evidence) => {
            if (!paymentTarget) return;
            void actions.markExpensePaid(paymentTarget.id, paymentReference, evidence).then((saved) => {
              if (saved) setPaymentTarget(null);
            });
          }}
        />
      ) : null}

      {canSubmitTravel ? (
        <SubmitTravelModal
          isOpen={travelOpen}
          onClose={() => setTravelOpen(false)}
          onSubmitted={() => void refresh()}
        />
      ) : null}

      {canSubmitExpense ? (
        <SubmitExpenseModal
          categories={categories}
          isOpen={submitOpen}
          loading={loading}
          submissionHints={submissionHints}
          submitting={actions.submittingExpense}
          travelRequests={travelRequests}
          onCategoryChange={loadSubmissionHints}
          onClose={() => setSubmitOpen(false)}
          onSubmit={actions.submitExpense}
        />
      ) : null}

      {canAccessExpenses && tab === 'expenses' ? (
        <PageInformation title="Expense Categories">
          <ExpenseCategoryGrid categories={categories} loading={loading} />
        </PageInformation>
      ) : null}

      {canAccessExpenses ? (
        <PageTabPanel id="expenses" activeTab={tab}>
          <div data-tour-anchor="expenses.claim-actions">
            <ExpenseClaimsTable
              busyKey={actions.busyKey}
              canApprove={canApproveExpense}
              canMarkPayment={canMarkPayment}
              categories={categories}
              employeeLabels={employeeLabels}
              expenses={expenses}
              loading={loading}
              travelRequestLabels={travelRequestLabels}
              onApprove={actions.openApproveExpense}
              onMarkPaid={setPaymentTarget}
              onReject={(row) => {
                if (!row.pendingApprovalStepId) {
                  setNotice({
                    variant: 'warning',
                    message: 'Refresh the expense board before rejecting this claim.',
                  });
                  return;
                }
                actions.setRejectTarget({
                  kind: 'expense',
                  id: row.id,
                  expectedWorkflowStepId: row.pendingApprovalStepId,
                });
              }}
            />
          </div>
        </PageTabPanel>
      ) : null}

      {canAccessTravel ? (
        <PageTabPanel id="travel" activeTab={tab}>
          <TravelRequestsTable
            busyKey={actions.busyKey}
            canApprove={canApproveTravel}
            employeeLabels={employeeLabels}
            loading={loading}
            rows={travelRequests}
            onApprove={(row) => void actions.approveTravel(row)}
            onReject={(row) => {
              if (!row.pendingApprovalStepId) {
                setNotice({
                  variant: 'warning',
                  message: 'Refresh the travel requests before rejecting this request.',
                });
                return;
              }
              actions.setRejectTarget({
                kind: 'travel',
                id: row.id,
                expectedWorkflowStepId: row.pendingApprovalStepId,
              });
            }}
          />
        </PageTabPanel>
      ) : null}
    </div>
  );
};

export default ExpensesPage;
