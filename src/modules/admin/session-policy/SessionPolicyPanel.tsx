import { PERMISSIONS } from '../../../auth/permissions';
import { createPermissionService } from '../../../auth/permissionService';
import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import Input from '../../../components/common/Input';
import { useAuth } from '../../../contexts/AuthContext';

import { useSessionPolicy } from './useSessionPolicy';

const SessionPolicyEditor = () => {
  const state = useSessionPolicy();
  return (
    <Card>
      <h2 className="text-lg font-semibold">Client session policy</h2>
      <p>
        New successful logins use the saved version. Existing sessions keep their saved policy and
        absolute expiry.
      </p>
      <p>
        Absolute duration is limited to 120 hours (five days). Access tokens stay short. Leave idle
        duration blank for no separate idle limit.
      </p>
      <Button
        variant="secondary"
        disabled={state.loading || state.saving}
        onClick={() => void state.reload()}
      >
        Reload
      </Button>
      {state.loading && <p role="status">Loading session policy...</p>}
      {state.error && <p role="alert">{state.error}</p>}
      {state.info && <p role="status">{state.info}</p>}
      {state.view && (
        <>
          <p>
            Policy version {state.view.version} (
            {state.view.source === 'DEFAULT' ? 'Default' : 'Company configured'})
          </p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void state.save();
            }}
          >
            <fieldset
              disabled={state.loading || state.saving}
              className="grid gap-3 py-3 sm:grid-cols-2"
            >
              <Input
                label="Absolute duration (hours)"
                type="number"
                min={1 / 60}
                max={120}
                step="any"
                value={state.form.absoluteHours}
                onChange={(event) => state.change('absoluteHours', event.target.value)}
                required
              />
              <Input
                label="Idle duration (minutes)"
                type="number"
                min={1}
                step="any"
                value={state.form.idleMinutes}
                onChange={(event) => state.change('idleMinutes', event.target.value)}
                optionalLabel="Optional"
              />
              <Input
                label="Access duration (minutes)"
                type="number"
                min={1 / 60}
                max={60}
                step="any"
                value={state.form.accessMinutes}
                onChange={(event) => state.change('accessMinutes', event.target.value)}
                required
              />
              <Input
                label="Change reason"
                value={state.form.reason}
                onChange={(event) => state.change('reason', event.target.value)}
                maxLength={1000}
                required
              />
              <Button type="submit" busy={state.saving}>
                Save session policy
              </Button>
            </fieldset>
          </form>
          <h3 className="font-semibold">Recent policy revisions</h3>
          {state.view.revisions.length === 0 ? (
            <p>No administrator revisions yet.</p>
          ) : (
            <ol className="space-y-2">
              {state.view.revisions.map((revision) => (
                <li key={revision.id}>
                  <p>
                    Version {revision.version}: {revision.reason}
                  </p>
                  <p className="text-sm">
                    Changed by {revision.actorUserId} at{' '}
                    {new Date(revision.createdAt).toLocaleString()}
                  </p>
                  <p className="text-sm">
                    Absolute {revision.afterPolicy.absoluteTtlSeconds / 3600} hours; idle{' '}
                    {revision.afterPolicy.idleTtlSeconds === null
                      ? 'none'
                      : `${revision.afterPolicy.idleTtlSeconds / 60} minutes`}
                    ; access {revision.afterPolicy.accessTtlSeconds / 60} minutes.
                  </p>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </Card>
  );
};

const SessionPolicyPanel = () => {
  const { clientSession } = useAuth();
  const allowed = createPermissionService(clientSession).canScopedPermission(
    PERMISSIONS.sessionPolicyConfigure,
    ['ALL']
  );
  return allowed ? (
    <SessionPolicyEditor />
  ) : (
    <p>Company-wide session policy configuration access is required.</p>
  );
};
export default SessionPolicyPanel;
