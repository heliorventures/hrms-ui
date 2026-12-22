import type { GraphQLClient } from 'graphql-request';
import { useState } from 'react';

import type { usePayrollDraftActions } from '../hooks/usePayrollDraftActions';
import type { PayrollReviewPermissions } from '../taxProjectionTypes';

import { EmployeePayableLedger } from './EmployeePayableLedger';
import PayrollDraftReview from './PayrollDraftReview';
import { PayrollLiabilityPolicy } from './PayrollLiabilityPolicy';
import PeriodEditor from './PeriodEditor';

const sourcePeriod = (draft: { year?: number; month?: number }) => ({year:draft.year??0,month:draft.month??0});

export const PayrollStoredDraftPanel = ({
  actions,
  permissions,
  client,
}: {
  actions: ReturnType<typeof usePayrollDraftActions>;
  permissions: PayrollReviewPermissions;
  client: GraphQLClient;
}) => {
  const { draft } = actions;
  const [correction, setCorrection] = useState<{ cycleId: string; employeeId: string } | null>(
    null
  );
  if (!draft) return null;
  const period=sourcePeriod(draft);
  const canCorrect = permissions.prepare && !draft.review;
  const selected = canCorrect && correction?.cycleId === draft.cycle_id ? correction : null;
  return (
    <>
      <PayrollDraftReview
        key={`${draft.cycle_id}:${draft.revision}`}
        draft={draft}
        previousDraft={actions.previousDraft}
        busy={Boolean(actions.runBusy)}
        permissions={permissions}
        onFinalize={(employees) => void actions.finalize(employees)}
        onReview={(action, reason, employees) => void actions.review(action, reason, employees)}
        onDownload={() => void actions.downloadRegister()}
        onPaymentDate={(date) => void actions.savePaymentDate(date)}
        onRecalculate={() => void actions.runPayroll(draft.cycle_id)}
        onCorrect={
          canCorrect
            ? (employeeId) => setCorrection({ cycleId: draft.cycle_id, employeeId })
            : undefined
        }
      />
      <EmployeePayableLedger key={`${draft.cycle_id}:${draft.revision}`} client={client} employees={draft.employees} year={period.year} month={period.month} permissions={permissions} />
      <PayrollLiabilityPolicy client={client} canConfigure={permissions.configure === true} />
      {selected && draft.year && draft.month && (
        <section aria-label="Monthly input correction" className="space-y-2 rounded border p-3">
          <h3 className="font-semibold">Correct monthly input</h3>
          <p className="text-sm">
            Save the source input, then recalculate this payroll draft to review the changes.
          </p>
          <PeriodEditor
            client={client}
            employeeId={selected.employeeId}
            year={draft.year}
            month={draft.month}
          />
        </section>
      )}
    </>
  );
};
