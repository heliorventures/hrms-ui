import type { GraphQLClient } from 'graphql-request';

import { PERMISSIONS } from '../../../../auth/permissions';
import { createPermissionService } from '../../../../auth/permissionService';
import { useAuth } from '../../../../contexts/AuthContext';

import {
  ProbationAdmissionFactFields,
  ProbationAdmissionFactPreview,
} from './ProbationAdmissionFactFields';
import { useProbationAdmissionFactCorrection } from './useProbationAdmissionFactCorrection';

export const ProbationAdmissionFactCorrection = ({
  client,
  employeeId,
  onCorrected,
}: {
  client: GraphQLClient;
  employeeId: string;
  onCorrected: () => void;
}) => {
  const { clientSession } = useAuth();
  const allowed = createPermissionService(clientSession).canScopedPermission(
    PERMISSIONS.employeeProbationManage,
    ['ALL']
  );
  const state = useProbationAdmissionFactCorrection(
    client,
    employeeId,
    clientSession,
    allowed,
    onCorrected
  );
  if (!allowed) return null;
  return (
    <section aria-label="Correct admission facts" className="space-y-2">
      <h4>Correct admission facts</h4>
      <p>
        Review the original policy and the effect of correcting the joining date or employment type.
        Material changes invalidate pending probation decisions.
      </p>
      {state.error ? <p role="alert">{state.error}</p> : null}
      {state.loaded && !state.facts && !state.error ? (
        <p>No admission decision is recorded for this employee.</p>
      ) : null}
      <ProbationAdmissionFactFields state={state} />
      <ProbationAdmissionFactPreview state={state} />
    </section>
  );
};
