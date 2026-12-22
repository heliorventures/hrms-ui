import ProbationApplicabilityFields from './ProbationApplicabilityFields';
import { policyFieldsError } from './probationPolicyForm';
import ProbationWorkflowFields from './ProbationWorkflowFields';
import { useProbationPolicy } from './useProbationPolicy';

const ProbationPolicyPanel = () => {
  const { current, workflows, fields, setFields, busy, loaded, error, message, save } =
    useProbationPolicy();
  return (
    <section aria-label="Probation policy">
      <h2>Probation policy</h2>
      <p>
        Latest policy version: {current?.version ?? 'Not configured'}. Existing cases retain their
        reviewed policy.
      </p>
      {!fields.applicabilityMode ? (
        <p>
          Choose which new hires require probation. Record an explicit rule before admitting new
          employees.
        </p>
      ) : null}
      {fields.applicabilityMode === 'NO_NEW_HIRES' ? (
        <p>This rule excludes new hires from probation once the recorded version takes effect.</p>
      ) : (
        <p>Eligibility uses calendar months from joining.</p>
      )}
      {error ? (
        <p role="alert">{error} Reopen this tab to refresh the reviewed policy before retrying.</p>
      ) : null}
      {message ? <p role="status">{message}</p> : null}
      <fieldset disabled={busy || !loaded}>
        <legend>New-hire probation policy</legend>
        <ProbationApplicabilityFields fields={fields} onChange={setFields} />
        {fields.applicabilityMode && fields.applicabilityMode !== 'NO_NEW_HIRES' ? (
          <ProbationWorkflowFields fields={fields} workflows={workflows} onChange={setFields} />
        ) : null}
        <label>
          Policy effective date{' '}
          <input
            type="date"
            value={fields.effectiveFrom}
            onChange={(event) => setFields({ ...fields, effectiveFrom: event.target.value })}
          />
        </label>
        <label>
          Policy review reason{' '}
          <input
            value={fields.reason}
            onChange={(event) => setFields({ ...fields, reason: event.target.value })}
            maxLength={500}
          />
        </label>
        <button
          type="button"
          disabled={Boolean(policyFieldsError(fields))}
          onClick={() => void save()}
        >
          Record probation policy
        </button>
      </fieldset>
    </section>
  );
};
export default ProbationPolicyPanel;
