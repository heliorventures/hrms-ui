import { useEffect, useMemo } from 'react';

import { PERMISSIONS } from '../../auth/permissions';
import { authorizationStateKey, createPermissionService } from '../../auth/permissionService';
import FeedbackToast from '../../components/common/FeedbackToast';
import PageHeader from '../../components/common/PageHeader';
import { useAuth } from '../../contexts/AuthContext';
import { useGraphClient } from '../../hooks/useGraphClient';

import { BankPaymentsWorkspace } from './bank/BankPaymentsWorkspace';
import { PayrollReviewWorkspace } from './components/PayrollReviewWorkspace';
import PayrollWorkspaceNavigation, {
  PayrollWorkspaceTaskMenu,
} from './components/PayrollWorkspaceNavigation';
import PayrollWorkspacePanels from './components/PayrollWorkspacePanels';
import { FnfWorkspace } from './fnf/FnfWorkspace';
import { usePayrollBoard } from './hooks/usePayrollBoard';
import { usePayrollBoardActions } from './hooks/usePayrollBoardActions';
import { usePayrollExports } from './hooks/usePayrollExports';
import { usePayrollWorkspace } from './hooks/usePayrollWorkspace';
import { payrollWorkspaceTasks } from './payrollWorkspace';
import { SalaryPaymentRefundWorkspace } from './refunds/SalaryPaymentRefundWorkspace';

const PayrollAuthorityWorkspaces = ({
  client,
  ownerKey,
  review,
  bank,
  fnf,
  refunds,
}: {
  client: ReturnType<typeof useGraphClient>;
  ownerKey: string;
  review: boolean;
  bank: boolean;
  fnf: boolean;
  refunds: boolean;
}) => {
  if (!review && !bank && !fnf && !refunds) return null;
  return (
    <div className="space-y-3">
      {review && <PayrollReviewWorkspace client={client} ownerKey={ownerKey} />}
      {bank && <BankPaymentsWorkspace client={client} />}
      {fnf && <FnfWorkspace client={client} />}
      {refunds && <SalaryPaymentRefundWorkspace client={client} />}
    </div>
  );
};

const PayrollPage = () => {
  const client = useGraphClient('client');
  const { clientSession, tenantId, user } = useAuth();
  const permissions = useMemo(() => createPermissionService(clientSession), [clientSession]);
  const ownerKey = `${tenantId ?? 'no-tenant'}:${user?.id ?? 'no-user'}:${authorizationStateKey(clientSession)}`;
  const canManagePayroll = permissions.canCapability('action.payroll.manage');
  const canReviewPayroll = [
    PERMISSIONS.payrollPrepare,
    PERMISSIONS.payrollSubmit,
    PERMISSIONS.payrollApprove,
    PERMISSIONS.payrollGenerate,
    PERMISSIONS.payrollRegisterExport,
    PERMISSIONS.payrollReviewConfigure,
  ].some((permission) => permissions.canScopedPermission(permission, ['ALL']));
  const canBankPayments = [
    PERMISSIONS.payrollBankPrepare,
    PERMISSIONS.payrollBankExport,
    PERMISSIONS.payrollBankReconcile,
    PERMISSIONS.payrollBankConfigure,
  ].some((permission) => permissions.canScopedPermission(permission, ['ALL']));
  const canFnf = [
    PERMISSIONS.payrollFnfPrepare,
    PERMISSIONS.payrollFnfApprove,
    PERMISSIONS.payrollFnfRecovery,
    PERMISSIONS.payrollFnfConfigure,
    PERMISSIONS.payrollFnfCashSettle,
  ].some((permission) => permissions.canScopedPermission(permission, ['ALL']));
  const canRefundSalary = permissions.canScopedPermission(PERMISSIONS.payrollSalaryPaymentRefund, [
    'ALL',
  ]);
  const canExportPayroll = permissions.canCapability('action.payroll.export');
  const canReadAllPayslips = permissions.canScopedPermission(PERMISSIONS.payrollRead, ['ALL']);
  const board = usePayrollBoard(client, { enabled: canManagePayroll, ownerKey });
  const actions = usePayrollBoardActions({
    client,
    complianceForm: board.complianceForm,
    complianceReady: board.complianceReady,
    enabled: canManagePayroll,
    ownerKey,
    reload: board.loadData,
  });
  const payrollExports = usePayrollExports(client, {
    enabled: canExportPayroll && canManagePayroll,
    ownerKey,
  });
  const { setLatestCyclePeriod } = payrollExports;

  useEffect(() => {
    setLatestCyclePeriod(board.data?.payrollCycles[0]);
  }, [board.data?.payrollCycles, setLatestCyclePeriod]);

  const workspace = usePayrollWorkspace(
    payrollWorkspaceTasks(canReadAllPayslips, canExportPayroll, canBankPayments)
  );
  if (!canManagePayroll)
    return (
      <PayrollAuthorityWorkspaces
        key={ownerKey}
        client={client}
        ownerKey={ownerKey}
        review={canReviewPayroll}
        bank={canBankPayments}
        fnf={canFnf}
        refunds={canRefundSalary}
      />
    );
  return (
    <div className="space-y-3">
      <PageHeader
        title={workspace.workspace.label}
        retainTitle
        description="Salary and payroll settings carry forward. Monthly adjustments are for exceptions only."
        actions={<PayrollWorkspaceTaskMenu state={workspace} />}
      />
      <PayrollWorkspaceNavigation state={workspace} />
      {canFnf && <FnfWorkspace key={ownerKey} client={client} />}
      {canRefundSalary && <SalaryPaymentRefundWorkspace key={ownerKey} client={client} />}
      {board.error && (
        <FeedbackToast variant={'error'} messageKey={board.error}>
          {board.error}
        </FeedbackToast>
      )}
      <div className="space-y-2">
        <PayrollWorkspacePanels
          key={ownerKey}
          activeTask={workspace.task.id}
          tasks={workspace.tasks}
          ownerKey={ownerKey}
          client={client}
          board={board}
          actions={actions}
          exports={payrollExports}
        />
      </div>
    </div>
  );
};
export default PayrollPage;
