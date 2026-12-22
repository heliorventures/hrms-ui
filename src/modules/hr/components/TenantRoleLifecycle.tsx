import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import Input from '../../../components/common/Input';
import Select from '../../../components/common/Select';
import { useTenantRoleLifecycle } from '../useTenantRoleLifecycle';

const TenantRoleLifecycle = ({ onChanged }: { onChanged: () => void | Promise<void> }) => {
  const role = useTenantRoleLifecycle(onChanged);
  return (
    <Card>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void role.save();
        }}
      >
        <h2 className="font-semibold">Company role identities</h2>
        <p className="text-sm text-content-muted">
          Create a custom role, then assign permissions and scopes below. Role names do not grant
          access.
        </p>
        <Select
          label="Role identity"
          disabled={role.busy}
          value={role.selectedId}
          onChange={(event) => role.select(event.target.value)}
          options={[
            { value: '', label: 'New custom role' },
            ...role.roles.map((item) => ({
              value: item.id,
              label: item.isSystemRole ? `${item.name} (system)` : item.name,
            })),
          ]}
        />
        <Input
          label="Role name"
          disabled={role.busy}
          value={role.name}
          onChange={(event) => role.setName(event.target.value)}
          readOnly={role.selected?.isSystemRole}
          required
          maxLength={100}
          fullWidth
        />
        <Input
          label="Role change reason"
          disabled={role.busy}
          value={role.reason}
          onChange={(event) => role.setReason(event.target.value)}
          required
          maxLength={1000}
          fullWidth
        />
        {role.error && (
          <p role="alert" className="text-sm text-danger">
            {role.error}
          </p>
        )}
        <div className="flex gap-2">
          <Button type="submit" disabled={role.busy || role.selected?.isSystemRole}>
            {role.selectedId ? 'Rename role' : 'Create role'}
          </Button>
          {role.selectedId && (
            <Button
              type="button"
              variant="outline"
              disabled={role.busy || role.selected?.isSystemRole}
              onClick={() => void role.save(true)}
            >
              Archive role
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
};
export default TenantRoleLifecycle;
