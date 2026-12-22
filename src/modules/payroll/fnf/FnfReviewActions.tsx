import type { GraphQLClient } from 'graphql-request';
import { useState } from 'react';

import { ReviewFnfStatementDocument } from '../../../api/graphql/graphql';
import Button from '../../../components/common/Button';

import { fnfReviewActions } from './fnfAccess';
import type { Stage } from './fnfModel';
import type { useFnfCase } from './useFnfCase';
import type { FnfPermissions } from './useFnfPermissions';

export const FnfReviewActions = ({
  client,
  separationId,
  state,
  permissions,
  stage,
}: {
  client: GraphQLClient;
  separationId: string;
  state: ReturnType<typeof useFnfCase>;
  permissions: FnfPermissions;
  stage: Stage;
}) => {
  const [acknowledged, setAcknowledged] = useState(false);
  const actions = fnfReviewActions(permissions, stage);
  const draftLocked = state.busy || state.dirty;
  const review = (command: string) =>
    state.run(() =>
      client.request(ReviewFnfStatementDocument, {
        separationId,
        fnfId: stage.fnf_id,
        revision: stage.revision,
        fingerprint: stage.fingerprint,
        command,
        reason: state.values.reason,
      })
    );
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {actions.submit && (
          <Button disabled={draftLocked} onClick={() => void review('SUBMIT')}>
            Submit exact statement for approval
          </Button>
        )}
        {actions.approve && (
          <Button disabled={draftLocked} onClick={() => void review('APPROVE')}>
            Approve and lock exact statement
          </Button>
        )}
        {actions.reject && (
          <Button disabled={state.busy} onClick={() => void review('REJECT')}>
            Reject for correction
          </Button>
        )}
      </div>
      {actions.issue && (
        <div>
          <label>
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
            />{' '}
            I reviewed this saved revision, source balances and residual repayment arrangements.
          </label>
          <Button disabled={draftLocked || !acknowledged} onClick={() => void state.finalize()}>
            Issue approved statement
          </Button>
        </div>
      )}
    </div>
  );
};
