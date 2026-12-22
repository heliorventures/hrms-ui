import type { GraphQLClient } from 'graphql-request';
import { useState } from 'react';

import Button from '../../../../components/common/Button';

import { InfoCard } from './InfoCard';
import { LegacyProbationReview } from './LegacyProbationReview';
import { ProbationAdmissionFactCorrection } from './ProbationAdmissionFactCorrection';
import { ProbationHistoryCorrection } from './ProbationHistoryCorrection';
import { ProbationReleaseReconciliation } from './ProbationReleaseReconciliation';
import { ProbationWorkflow } from './ProbationWorkflow';
import { ProbationYearCloseReview } from './ProbationYearCloseReview';
import { useProbationManagement } from './useProbationManagement';

const classificationLabels: Partial<Record<string, string>> = {
  REQUIRED: 'Required',
  NONE: 'No probation',
  LEGACY_EXEMPT: 'Reviewed legacy exemption',
};

const ProbationSummary = ({
  state,
}: {
  state: NonNullable<ReturnType<typeof useProbationManagement>['state']>;
}) => (
  <div className="space-y-3">
    <p>Planned end: {state.plannedEnd ?? 'Not recorded'}</p>
    <p>Probation classification: {classificationLabels[state.classification] ?? 'Needs review'}</p>
    <p>
      Confirmation: {state.confirmationDate ?? 'Not recorded'} (
      {state.provenance === 'HR_CONFIRMED' ? 'HR confirmed' : 'Unverified or imported'})
    </p>
    {state.classification === 'UNKNOWN' ? (
      <p>
        Review the employee&apos;s records, then record the planned end, successful confirmation, or
        documented no-probation hire. Existing leave balances require separate review.
      </p>
    ) : null}
  </div>
);

const ProbationManagementView = ({
  client,
  employeeId,
  onCorrected,
}: {
  client: GraphQLClient;
  employeeId: string;
  onCorrected: () => void;
}) => {
  const { state, date, setDate, reason, setReason, action, setAction, error, saving, save } =
    useProbationManagement({ client, employeeId });
  return (
    <InfoCard title="Probation" subtitle="Review probation dates and confirmation">
      {error ? <p role="alert">{error}</p> : null}
      {state ? (
        <div className="space-y-3">
          <ProbationSummary state={state} />
          <ProbationAdmissionFactCorrection
            client={client}
            employeeId={employeeId}
            onCorrected={onCorrected}
          />
          <ProbationWorkflow
            client={client}
            employeeId={employeeId}
            employeeRevision={state.revision}
          />
          <LegacyProbationReview client={client} employeeId={employeeId} />
          {state.provenance === 'HR_CONFIRMED' ? (
            <>
              <ProbationReleaseReconciliation client={client} employeeId={employeeId} />
              <ProbationYearCloseReview client={client} employeeId={employeeId} />
              <ProbationHistoryCorrection client={client} employeeId={employeeId} />
            </>
          ) : null}
          <label className="block">
            Action{' '}
            <select
              value={action}
              onChange={(event) =>
                setAction(
                  event.target.value as
                    'PLAN' | 'CONFIRM' | 'REVERSE' | 'DISCARD_IMPORTED' | 'NO_PROBATION'
                )
              }
            >
              <option value="PLAN">Set planned end</option>
              <option value="REVERSE">Reverse successful confirmation</option>
              <option value="DISCARD_IMPORTED">Discard unverified confirmation date</option>
              <option value="NO_PROBATION">Document no probation</option>
            </select>
          </label>
          {action === 'REVERSE' ? (
            <p>
              Existing accrued balances become unavailable. HR must review any previously posted
              credit and allocations.
            </p>
          ) : null}
          {action === 'NO_PROBATION' ? (
            <p>
              Confirm the employee was hired without probation. This clears any planned probation
              end and records your reason.
            </p>
          ) : null}
          <label className="block">
            {action === 'NO_PROBATION' ? 'Joining date' : 'Date'}{' '}
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </label>
          <label className="block">
            Reason{' '}
            <input
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
          <Button
            type="button"
            size="sm"
            disabled={saving || !date || !reason.trim()}
            onClick={() => void save()}
          >
            Save probation action
          </Button>
        </div>
      ) : (
        <p>Probation details unavailable.</p>
      )}
    </InfoCard>
  );
};

const ProbationManagement = (props: { client: GraphQLClient; employeeId: string }) => {
  const [revision, setRevision] = useState(0);
  return (
    <ProbationManagementView
      key={revision}
      client={props.client}
      employeeId={props.employeeId}
      onCorrected={() => setRevision((value) => value + 1)}
    />
  );
};

export default ProbationManagement;
