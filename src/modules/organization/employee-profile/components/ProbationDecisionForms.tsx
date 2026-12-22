import type { GraphQLClient } from 'graphql-request';

import Button from '../../../../components/common/Button';

import { ProbationDelegationForm } from './ProbationDelegationForm';
import type { useProbationWorkflow } from './useProbationWorkflow';

type State = ReturnType<typeof useProbationWorkflow>;
export const ProbationHodForm = ({ client, state }: { client: GraphQLClient; state: State }) => {
  const {
    item,
    assessment,
    setAssessment,
    recommendation,
    setRecommendation,
    reason,
    setReason,
    saving,
    submit,
    refresh,
  } = state;
  if (!item) return null;
  return (
    <>
      <ProbationDelegationForm client={client} item={item} onSaved={refresh} />
      <label>
        Assessment <textarea value={assessment} onChange={(e) => setAssessment(e.target.value)} />
      </label>
      <label>
        Recommendation{' '}
        <select value={recommendation} onChange={(e) => setRecommendation(e.target.value)}>
          <option value="CONFIRM">Confirm</option>
          <option value="REJECT">Reject</option>
          <option value="EXTEND">Extend</option>
        </select>
      </label>
      <label>
        Reason <input value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <Button
        type="button"
        size="sm"
        disabled={saving || !assessment.trim() || !reason.trim() || !item.workflowStepId}
        onClick={() => void submit('assess')}
      >
        Submit assessment
      </Button>
    </>
  );
};
export const ProbationHrForm = ({ state }: { state: State }) => {
  const { item, outcome, setOutcome, date, setDate, reason, setReason, saving, submit } = state;
  if (!item) return null;
  return (
    <>
      <label>
        Decision{' '}
        <select value={outcome} onChange={(e) => setOutcome(e.target.value)}>
          <option value="CONFIRM">Confirm</option>
          <option value="REJECT">Reject</option>
          <option value="EXTEND">Extend</option>
        </select>
      </label>
      {outcome !== 'REJECT' ? (
        <label>
          {outcome === 'EXTEND' ? 'New eligible from' : 'Effective date'}{' '}
          <input
            type="date"
            min={item.eligibleFrom}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
      ) : null}
      <label>
        Reason <input value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <Button
        type="button"
        size="sm"
        disabled={
          saving || !reason.trim() || (outcome !== 'REJECT' && !date) || !item.workflowStepId
        }
        onClick={() => void submit('decide')}
      >
        Submit HR decision
      </Button>
    </>
  );
};
