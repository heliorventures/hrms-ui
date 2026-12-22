import type { GraphQLClient } from 'graphql-request';

import { canReadFnf } from './fnfAccess';
import { FnfCaseHeader } from './FnfCaseHeader';
import { FnfCashWorkspace } from './FnfCashWorkspace';
import { FnfDraftEditor } from './FnfDraftEditor';
import type { Issued } from './fnfModel';
import { FnfReviewActions } from './FnfReviewActions';
import { FnfStatementView } from './FnfStatementView';
import { useFnfCase } from './useFnfCase';
import { useFnfPermissions } from './useFnfPermissions';

const IssuedFnfCash = ({
  client,
  issued,
  onAccepted,
}: {
  client: GraphQLClient;
  issued: Issued | null | undefined;
  onAccepted: () => Promise<void>;
}) => {
  if (!issued || !issued.statement.fnfId) return null;
  return (
    <FnfCashWorkspace client={client} fnfId={issued.statement.fnfId} onAccepted={onAccepted} />
  );
};

export const FnfCaseWorkspace = ({
  client,
  separationId,
}: {
  client: GraphQLClient;
  separationId: string;
}) => {
  const permissions = useFnfPermissions();
  const state = useFnfCase(client, separationId);
  const canRead = canReadFnf(permissions);
  if (!canRead) return <p>F&F financial review requires separate Payroll authority.</p>;
  const stage = state.data?.candidates.stage;
  const statement = state.data?.issued?.statement ?? state.data?.review.settlement?.financials;
  return (
    <div className="space-y-4">
      <FnfCaseHeader state={state} />
      {statement && <FnfStatementView statement={statement} cash={state.data?.issued?.cash} />}
      {permissions.cashSettle && (
        <IssuedFnfCash client={client} issued={state.data?.issued} onAccepted={state.load} />
      )}
      {state.data && !state.data.issued && (
        <FnfDraftEditor
          client={client}
          separationId={separationId}
          state={state}
          permissions={permissions}
        />
      )}
      {stage && !state.data?.issued && (
        <FnfReviewActions
          key={`${stage.revision}:${stage.fingerprint}`}
          client={client}
          separationId={separationId}
          state={state}
          permissions={permissions}
          stage={stage}
        />
      )}
    </div>
  );
};
