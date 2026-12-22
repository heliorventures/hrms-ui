import Input from '../../../components/common/Input';
import Select from '../../../components/common/Select';
import type { SelectOption } from '../employeeFormOptions';

import type { EmployeeCreateValues, UpdateEmployeeField } from './employeeCreateForm';

interface Props {
  values: EmployeeCreateValues;
  update: UpdateEmployeeField;
  manageLogin: boolean;
  roles: SelectOption[];
}
const EmployeeCreateLogin = ({ values: v, update, manageLogin, roles }: Props) => {
  if (!manageLogin)
    return (
      <p className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-content-muted">
        Login account creation requires RBAC admin access.
      </p>
    );
  return (
    <div className="rounded-lg border border-line bg-canvas px-3 py-3">
      <label className="flex items-center gap-2 text-sm font-medium text-content-primary">
        <input
          type="checkbox"
          checked={v.createLogin}
          onChange={(event) => update('createLogin', event.target.checked)}
          className="h-4 w-4 rounded border-line text-primary-600 focus:ring-primary-500"
        />
        Create login account
      </label>
      {v.createLogin && (
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Input
              label="Username"
              value={v.username}
              onChange={(event) => update('username', event.target.value)}
              fullWidth
              required
              autoComplete="off"
              placeholder="mobile number or unique name"
            />
            <Input
              label="Email"
              type="email"
              value={v.email}
              onChange={(event) => update('email', event.target.value)}
              fullWidth
              autoComplete="off"
              placeholder="optional"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Input
              label="Initial Password"
              type="password"
              value={v.initialPassword}
              onChange={(event) => update('initialPassword', event.target.value)}
              fullWidth
              required
              minLength={8}
              autoComplete="new-password"
            />
            <Input
              label="Confirm Password"
              type="password"
              value={v.confirmPassword}
              onChange={(event) => update('confirmPassword', event.target.value)}
              fullWidth
              required
              minLength={8}
              autoComplete="new-password"
            />
          </div>
          <Select
            label="Initial Role"
            value={v.roleId}
            onChange={(event) => update('roleId', event.target.value)}
            options={roles.length ? roles : [{ value: '', label: 'No role assigned' }]}
            fullWidth
          />
          <p className="text-xs text-content-muted">
            The employee must change this temporary password at next login.
          </p>
        </div>
      )}
    </div>
  );
};
export default EmployeeCreateLogin;
