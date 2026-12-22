import type { useProbationAdmissionFactCorrection } from './useProbationAdmissionFactCorrection';

type State = ReturnType<typeof useProbationAdmissionFactCorrection>;

export const ProbationAdmissionFactFields = ({ state }: { state: State }) => {
  const { facts } = state;
  if (!facts) return null;
  return (
    <>
      <p>
        Current joining date: {facts.dateOfJoining}; employment type:{' '}
        {facts.employmentType ?? 'Not recorded'}
      </p>
      <p>
        Admission result: {facts.currentResult.replace(/_/g, ' ')}; policy version:{' '}
        {facts.policyVersion}
      </p>
      <p>
        Frozen policy: {facts.applicabilityMode.replace(/_/g, ' ')}
        {facts.employmentTypes.length ? ` (${facts.employmentTypes.join(', ')})` : ''}
      </p>
      {facts.joiningDateLocked ? (
        <p>The joining date is locked because confirmation and leave history are finalized.</p>
      ) : null}
      <label className="block">
        Corrected joining date{' '}
        <input
          type="date"
          value={state.date}
          disabled={state.applying || facts.joiningDateLocked}
          onChange={(event) => state.updateDate(event.target.value)}
        />
      </label>
      <label className="block">
        Corrected employment type{' '}
        <input
          value={state.employmentType}
          maxLength={100}
          disabled={state.applying}
          onChange={(event) => state.updateEmploymentType(event.target.value)}
        />
      </label>
      <label className="block">
        Correction reason{' '}
        <input
          value={state.reason}
          maxLength={500}
          disabled={state.applying}
          onChange={(event) => state.setReason(event.target.value)}
        />
      </label>
      <button
        type="button"
        disabled={state.busy || !state.date || !state.reason.trim()}
        onClick={() => void state.preview()}
      >
        Preview correction
      </button>
    </>
  );
};

export const ProbationAdmissionFactPreview = ({ state }: { state: State }) => {
  const preview = state.reviewed?.preview;
  if (!preview) return null;
  return (
    <div className="space-y-2">
      <p>
        Reviewed result:{' '}
        {preview.proposedRequired ? 'Probation required' : 'Probation not applicable'}
      </p>
      <p>Baseline eligible from: {preview.baselineEligibleFrom ?? 'Not applicable'}</p>
      <p>
        Eligible from after retained extension: {preview.retainedEligibleFrom ?? 'Not applicable'}
      </p>
      {preview.requiredRetained ? (
        <label className="block">
          <input
            type="checkbox"
            checked={state.acknowledged}
            disabled={state.busy}
            onChange={(event) => state.setAcknowledged(event.target.checked)}
          />{' '}
          I understand the existing required probation remains required; this correction does not
          waive it.
        </label>
      ) : null}
      <button
        type="button"
        disabled={
          state.busy || !state.reason.trim() || (preview.requiredRetained && !state.acknowledged)
        }
        onClick={() => void state.submit()}
      >
        Apply reviewed correction
      </button>
    </div>
  );
};
