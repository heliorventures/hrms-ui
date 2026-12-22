import type { GraphQLClient } from 'graphql-request';

import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';
import { exitDecisionFields } from '../../loans/exitDecisionForm';
import LoanFields from '../../loans/LoanFields';

import { FnfSourceSelection } from './FnfSourceSelection';
import { FnfValuationForm } from './FnfValuationForm';
import type { useFnfCase } from './useFnfCase';
import type { FnfPermissions } from './useFnfPermissions';

export const FnfDraftEditor = ({
  client,
  separationId,
  state,
  permissions,
}: {
  client: GraphQLClient;
  separationId: string;
  state: ReturnType<typeof useFnfCase>;
  permissions: FnfPermissions;
}) => {
  if (!state.data) return null;
  const { stage } = state.data.candidates;
  const canEdit =
    permissions.prepare && (!stage || ['PREPARED', 'REJECTED'].includes(stage.status));
  return (
    <fieldset disabled={state.busy} className="space-y-3">
      <Input
        label="Financial assessment evidence and decision reason"
        value={state.values.reason}
        onChange={(event) =>
          state.setValues((values) => ({ ...values, reason: event.target.value }))
        }
      />
      <FnfSourceSelection
        state={state}
        permissions={permissions}
        client={client}
        separationId={separationId}
      />
      {canEdit && (
        <>
          <FnfValuationForm
            client={client}
            separationId={separationId}
            date={state.date}
            candidates={state.data.candidates}
            onSaved={state.load}
          />
          <LoanFields
            fields={exitDecisionFields(state.data.exposure, state.data.owners, false)}
            values={state.values}
            onChange={(key, value) => {
              state.setValues((values) => ({ ...values, [key]: value }));
              state.setDirty(true);
            }}
          />
          {state.data.review.legacyFiguresFingerprint && (
            <Input
              label="Existing figure reconciliation reason"
              value={state.values.legacyReason}
              onChange={(event) =>
                state.setValues((values) => ({ ...values, legacyReason: event.target.value }))
              }
            />
          )}
          <Button disabled={state.busy} onClick={() => void state.save()}>
            Calculate and save authoritative statement
          </Button>
        </>
      )}
    </fieldset>
  );
};
