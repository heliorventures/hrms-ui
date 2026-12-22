import type { CreateEmployeeInput } from '../../../api/graphql/graphql';
import { toDateInputValue } from '../../../utils/dateInput';

export interface EmployeeCreateValues {
  employeeCode: string;
  codeOverrideReason: string;
  firstName: string;
  lastName: string;
  dateOfJoining: string;
  employmentType: string;
  departmentId: string;
  designationId: string;
  reportingManagerId: string;
  createLogin: boolean;
  username: string;
  email: string;
  initialPassword: string;
  confirmPassword: string;
  roleId: string;
}
export type UpdateEmployeeField = <K extends keyof EmployeeCreateValues>(
  key: K,
  value: EmployeeCreateValues[K]
) => void;
export interface EmployeeCreatePermissions {
  manageLogin: boolean;
  overrideCode: boolean;
}
export const emptyEmployeeForm = (manageLogin: boolean): EmployeeCreateValues => ({
  employeeCode: '',
  codeOverrideReason: '',
  firstName: '',
  lastName: '',
  dateOfJoining: toDateInputValue(),
  employmentType: '',
  departmentId: '',
  designationId: '',
  reportingManagerId: '',
  createLogin: manageLogin,
  username: '',
  email: '',
  initialPassword: '',
  confirmPassword: '',
  roleId: '',
});

const loginError = (form: EmployeeCreateValues, allowed: boolean) => {
  if (!form.createLogin) return null;
  if (!allowed) return 'Login account creation requires RBAC admin access.';
  if (!form.username.trim()) return 'Username is required when creating a login account.';
  if (form.initialPassword.length < 8) return 'Initial password must be at least 8 characters.';
  if (form.initialPassword !== form.confirmPassword)
    return 'Initial password and confirmation do not match.';
  return null;
};
export const employeeFormError = (
  form: EmployeeCreateValues,
  permissions: EmployeeCreatePermissions
) => {
  if (form.employeeCode.trim() && (!permissions.overrideCode || !form.codeOverrideReason.trim()))
    return 'An authorized employee code override requires a reason.';
  if (!form.firstName.trim() || !form.lastName.trim() || !form.dateOfJoining)
    return 'Enter the employee name and date of joining.';
  return loginError(form, permissions.manageLogin);
};
export const employeeInput = (
  form: EmployeeCreateValues,
  permissions: EmployeeCreatePermissions
): CreateEmployeeInput => ({
  firstName: form.firstName.trim(),
  lastName: form.lastName.trim(),
  dateOfJoining: form.dateOfJoining,
  ...(form.employmentType.trim() ? { employmentType: form.employmentType.trim() } : {}),
  ...(permissions.overrideCode && form.employeeCode.trim()
    ? {
        employeeCode: form.employeeCode.trim(),
        codeOverrideReason: form.codeOverrideReason.trim(),
      }
    : {}),
  ...(form.departmentId ? { departmentId: form.departmentId } : {}),
  ...(form.designationId ? { designationId: form.designationId } : {}),
  ...(form.reportingManagerId ? { reportingManagerId: form.reportingManagerId } : {}),
  ...(form.createLogin
    ? {
        loginAccount: {
          username: form.username.trim(),
          email: form.email.trim() || undefined,
          initialPassword: form.initialPassword,
          roleIds: form.roleId ? [form.roleId] : [],
        },
      }
    : {}),
});
/** Keep the uncertain-request identity stable without retaining a password in the retry key. */
export const employeeIntent = (input: CreateEmployeeInput) =>
  JSON.stringify({
    ...input,
    loginAccount: input.loginAccount
      ? {
          username: input.loginAccount.username,
          email: input.loginAccount.email,
          roleIds: input.loginAccount.roleIds,
        }
      : undefined,
  });
