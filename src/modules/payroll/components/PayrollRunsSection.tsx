import type { GraphQLClient } from 'graphql-request';

import type { usePayrollBoard } from '../hooks/usePayrollBoard';
import type { usePayrollBoardActions } from '../hooks/usePayrollBoardActions';
import { usePayrollReviewPermissions } from '../hooks/usePayrollReviewPermissions';

import PayrollCyclesCard from './PayrollCyclesCard';
import { PayrollStoredDraftPanel } from './PayrollStoredDraftPanel';

const PayrollRunsSection = ({
  board,
  actions,
  client,
}: {
  board: ReturnType<typeof usePayrollBoard>;
  actions: ReturnType<typeof usePayrollBoardActions>;
  client: GraphQLClient;
}) => {
  const permissions = usePayrollReviewPermissions();
  return (
    <>
      <div data-tour-anchor="payroll.cycles">
        <PayrollCyclesCard
          rows={board.data?.payrollCycles ?? []}
          form={actions.cycleForm}
          loading={board.loading}
          createBusy={actions.createBusy}
          createError={actions.createError}
          createOk={actions.createOk}
          runBusy={actions.runBusy}
          runError={actions.runError}
          runOk={actions.runOk}
          onChange={actions.setCycleField}
          onCreate={() => void actions.createCycle()}
          canPrepare={permissions.prepare}
          onRun={(payrollCycleId) => void actions.openDraft(payrollCycleId)}
          onCalculate={(payrollCycleId) => void actions.runPayroll(payrollCycleId)}
          onRepairDate={(payrollCycleId, date) => void actions.repairPaymentDate(payrollCycleId, date)}
        />
      </div>
      <PayrollStoredDraftPanel actions={actions} permissions={permissions} client={client} />
    </>
  );
};
export default PayrollRunsSection;
