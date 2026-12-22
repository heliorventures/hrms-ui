import type { GraphQLClient } from 'graphql-request';
import { useLayoutEffect, useRef } from 'react';

import Button from '../../../components/common/Button';
import { useAuth } from '../../../contexts/AuthContext';

import {
  useLeaveAdminEmployeeSearch,
  type LeaveEmployeeReference,
} from './useLeaveAdminEmployeeSearch';

interface PickerProps {
  client: GraphQLClient;
  value: string;
  onChange: (id: string) => void;
  initialEmployees?: LeaveEmployeeReference[];
  disabled?: boolean;
  required?: boolean;
}
type Lookup = ReturnType<typeof useLeaveAdminEmployeeSearch>;

const SearchStatus = ({ lookup }: { lookup: Lookup }) => {
  if (lookup.loading) return <p role="status">Searching employees…</p>;
  if (lookup.error) return <p role="alert">{lookup.error}</p>;
  if (lookup.search.trim() && lookup.results.length === 0)
    return <p role="status">No employees found.</p>;
  return null;
};

const SearchPages = ({ lookup, disabled }: { lookup: Lookup; disabled: boolean }) => {
  if (!lookup.search.trim()) return null;
  return (
    <div className="flex gap-2">
      <Button
        type="button"
        disabled={disabled || lookup.loading || lookup.offset === 0}
        onClick={() => lookup.setOffset(Math.max(0, lookup.offset - 50))}
      >
        Previous employees
      </Button>
      <Button
        type="button"
        disabled={disabled || lookup.loading || lookup.results.length < 50}
        onClick={() => lookup.setOffset(lookup.offset + 50)}
      >
        Next employees
      </Button>
    </div>
  );
};

const EmployeeOptions = ({
  value,
  options,
}: {
  value: string;
  options: Map<string, LeaveEmployeeReference>;
}) => (
  <>
    <option value="">Choose employee</option>
    {value && !options.has(value) ? (
      <option value={value} disabled>
        Selected employee unavailable
      </option>
    ) : null}
    {[...options.values()].map((employee) => (
      <option key={employee.id} value={employee.id}>
        {employee.fullName} ({employee.employeeCode})
        {employee.isActive === false ? ' — inactive' : ''}
      </option>
    ))}
  </>
);

const LeaveAdminEmployeePicker = ({
  client,
  value,
  onChange,
  initialEmployees = [],
  disabled = false,
  required = false,
}: PickerProps) => {
  const lookup = useLeaveAdminEmployeeSearch(client);
  const { clientSession } = useAuth();
  const owner = useRef({ client, clientSession });
  useLayoutEffect(() => {
    if (owner.current.client !== client || owner.current.clientSession !== clientSession) {
      owner.current = { client, clientSession };
      onChange('');
    }
  }, [client, clientSession, onChange]);
  const options = new Map(initialEmployees.map((employee) => [employee.id, employee]));
  for (const employee of lookup.results) options.set(employee.id, employee);
  if (lookup.selected) options.set(lookup.selected.id, lookup.selected);
  return (
    <div>
      <label className="block">
        Search employees{' '}
        <input
          type="search"
          value={lookup.search}
          disabled={disabled}
          onChange={(event) => lookup.setSearch(event.target.value)}
        />
      </label>
      <SearchStatus lookup={lookup} />
      <label className="block">
        Employee{' '}
        <select
          value={value}
          disabled={disabled}
          required={required}
          onChange={(event) => {
            lookup.setSelected(options.get(event.target.value) ?? null);
            onChange(event.target.value);
          }}
        >
          <EmployeeOptions value={value} options={options} />
        </select>
      </label>
      <SearchPages lookup={lookup} disabled={disabled} />
    </div>
  );
};

export default LeaveAdminEmployeePicker;
