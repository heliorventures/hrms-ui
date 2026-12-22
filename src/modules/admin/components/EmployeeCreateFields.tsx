import Input from '../../../components/common/Input';
import Select from '../../../components/common/Select';
import { UI_FIELD_LABELS } from '../../../constants/uiText';
import EmployeeDepartmentPicker from '../departments/EmployeeDepartmentPicker';
import { LOADING_EMPLOYEE_FORM_OPTION, type SelectOption } from '../employeeFormOptions';

import type { EmployeeCreateValues, UpdateEmployeeField } from './employeeCreateForm';

interface Fields {
  values: EmployeeCreateValues;
  update: UpdateEmployeeField;
}
export const EmployeeCreateIdentity = ({
  values: v,
  update,
  overrideCode,
}: Fields & { overrideCode: boolean }) => (
  <>
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <Input
        label={UI_FIELD_LABELS.employeeCode}
        name="new-employee-code"
        autoComplete="off"
        value={v.employeeCode}
        readOnly={!overrideCode}
        fullWidth
        placeholder="Allocated automatically"
        onChange={(event) => {
          if (overrideCode) update('employeeCode', event.target.value);
        }}
      />
      {overrideCode && v.employeeCode.trim() && (
        <Input
          label="Employee code override reason"
          value={v.codeOverrideReason}
          onChange={(event) => update('codeOverrideReason', event.target.value)}
          required
          fullWidth
          maxLength={1000}
        />
      )}
      <Input
        type="date"
        label={UI_FIELD_LABELS.dateOfJoining}
        name="new-employee-date-of-joining"
        autoComplete="off"
        value={v.dateOfJoining}
        onChange={(event) => update('dateOfJoining', event.target.value)}
        fullWidth
        required
      />
    </div>
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <Input
        label={UI_FIELD_LABELS.firstName}
        name="new-employee-first-name"
        autoComplete="off"
        value={v.firstName}
        onChange={(event) => update('firstName', event.target.value)}
        fullWidth
        required
      />
      <Input
        label={UI_FIELD_LABELS.lastName}
        name="new-employee-last-name"
        autoComplete="off"
        value={v.lastName}
        onChange={(event) => update('lastName', event.target.value)}
        fullWidth
        required
      />
    </div>
  </>
);
export const EmployeeCreateOrganization = ({
  values: v,
  update,
  directory,
}: Fields & {
  directory: { designations: SelectOption[]; managers: SelectOption[] };
}) => (
  <>
    <Input
      label="Employment type"
      name="new-employee-employment-type"
      autoComplete="off"
      value={v.employmentType}
      onChange={(event) => update('employmentType', event.target.value)}
      placeholder="For example: PERMANENT"
      fullWidth
    />
    <p className="text-sm text-content-secondary">
      Probation or Active status is set automatically from the company policy.
    </p>
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <EmployeeDepartmentPicker
        value={v.departmentId}
        onChange={(value) => update('departmentId', value)}
      />
      <Select
        label="Designation"
        value={v.designationId}
        onChange={(event) => update('designationId', event.target.value)}
        options={
          directory.designations.length ? directory.designations : [LOADING_EMPLOYEE_FORM_OPTION]
        }
        fullWidth
      />
    </div>
    <Select
      label={UI_FIELD_LABELS.reportingManager}
      value={v.reportingManagerId}
      onChange={(event) => update('reportingManagerId', event.target.value)}
      options={directory.managers.length ? directory.managers : [LOADING_EMPLOYEE_FORM_OPTION]}
      fullWidth
    />
  </>
);
