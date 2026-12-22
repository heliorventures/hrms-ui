import type { GraphQLClient } from 'graphql-request';

import Button from '../../../../components/common/Button';

import { ProbationHodForm, ProbationHrForm } from './ProbationDecisionForms';
import type { useProbationWorkflow } from './useProbationWorkflow';

type State = ReturnType<typeof useProbationWorkflow>;
const ReleaseStatus = ({ state }: { state: State }) => {
  const { item, canHr, saving, reason, setReason, submit, refresh } = state;
  if (!item?.releaseStatus) return null;
  return (
    <>
      <p>
        Leave release: {item.releaseStatus.replace(/_/g, ' ')}
        {item.releaseReason ? ` — ${item.releaseReason}` : ''}
      </p>
      <Button type="button" size="sm" disabled={saving} onClick={() => void refresh()}>
        Refresh release status
      </Button>
      {item.releaseStatus === 'REVIEW_REQUIRED' && canHr ? (
        <>
          <label>
            Review details <input value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <Button
            type="button"
            size="sm"
            disabled={saving || !reason.trim()}
            onClick={() => void submit('retry')}
          >
            Retry leave release
          </Button>
        </>
      ) : null}
    </>
  );
};
const RoutingActions = ({ state }: { state: State }) => {
  const { item, canManage, saving, reason, setReason, submit } = state;
  if (!canManage || !item) return null;
  if (['CANCELLED', 'REJECTED'].includes(item.state))
    return (
      <Button type="button" size="sm" disabled={saving} onClick={() => void submit('start')}>
        Start a new case
      </Button>
    );
  if (!['BLOCKED', 'HOD_REVIEW', 'HR_REVIEW'].includes(item.state)) return null;
  return (
    <>
      <label>
        Routing reason <input value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <Button
        type="button"
        size="sm"
        disabled={saving || !reason.trim()}
        onClick={() => void submit('reroute')}
      >
        Reroute case
      </Button>
      <Button
        type="button"
        size="sm"
        disabled={saving || !reason.trim()}
        onClick={() => void submit('cancel')}
      >
        Cancel case
      </Button>
    </>
  );
};
export const ProbationCaseContent = ({
  client,
  state,
}: {
  client: GraphQLClient;
  state: State;
}) => {
  const { item, canHod, canHr } = state;
  if (!item) return null;
  return (
    <>
      <p>Status: {item.state.replace(/_/g, ' ')}</p>
      <p>Eligible from: {item.eligibleFrom}</p>
      {item.state === 'BLOCKED' ? (
        <p>Routing needs HR review before the HOD can assess this case.</p>
      ) : null}
      <RoutingActions state={state} />
      {item.assessment ? (
        <p>
          HOD assessment: {item.assessment} ({item.recommendation})
        </p>
      ) : null}
      {item.confirmationDate ? <p>Confirmed from: {item.confirmationDate}</p> : null}
      <ReleaseStatus state={state} />
      {item.state === 'HOD_REVIEW' && canHod ? (
        <ProbationHodForm client={client} state={state} />
      ) : null}
      {item.state === 'HR_REVIEW' && canHr ? <ProbationHrForm state={state} /> : null}
    </>
  );
};
