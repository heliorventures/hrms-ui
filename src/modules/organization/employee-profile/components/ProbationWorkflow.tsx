import type { GraphQLClient } from 'graphql-request';

import Button from '../../../../components/common/Button';

import { ProbationCaseContent } from './ProbationCaseContent';
import { useProbationWorkflow } from './useProbationWorkflow';

export const ProbationWorkflow = (props: {
  client: GraphQLClient;
  employeeId: string;
  employeeRevision: number;
}) => {
  const state = useProbationWorkflow(props);
  const { canRead, canManage, item, loaded, error, saving, submit } = state;
  const canStart = loaded && !item && !error && canManage;
  if (!canRead) return null;
  return (
    <section aria-label="Probation confirmation" className="space-y-3">
      <h4>Confirmation workflow</h4>
      {loaded && !item ? (
        <p>
          No confirmation case is open. A company administrator must configure the probation policy
          in Company settings, then HR must start a case to route its required assessments.
        </p>
      ) : null}
      {error ? (
        <>
          <p role="alert">{error}</p>
          <Button type="button" size="sm" disabled={saving} onClick={() => void state.refresh()}>
            Refresh confirmation case
          </Button>
        </>
      ) : null}
      {!loaded ? <p>Loading confirmation workflow?</p> : null}
      {canStart ? (
        <Button type="button" size="sm" disabled={saving} onClick={() => void submit('start')}>
          Start confirmation case
        </Button>
      ) : null}
      <ProbationCaseContent client={props.client} state={state} />
    </section>
  );
};
