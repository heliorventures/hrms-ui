import type { Stage } from './fnfModel';
import type { FnfPermissions } from './useFnfPermissions';

export const canReadFnf = (permissions: FnfPermissions) =>
  permissions.prepare || permissions.approve || permissions.recover;

export const fnfReviewActions = (permissions: FnfPermissions, stage: Stage) => {
  const checker = permissions.approve && stage.prepared_by !== permissions.userId;
  return {
    submit: permissions.prepare && stage.status === 'PREPARED',
    approve: checker && stage.status === 'SUBMITTED',
    reject: checker && ['SUBMITTED', 'APPROVED_LOCKED'].includes(stage.status),
    issue: permissions.recover && stage.status === 'APPROVED_LOCKED',
  };
};
