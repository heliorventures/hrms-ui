import { useState } from 'react';

import { EmployeeDepartmentReferencesDocument } from '../../../api/departments/graphql';
import Button from '../../../components/common/Button';
import FeedbackToast from '../../../components/common/FeedbackToast';
import Input from '../../../components/common/Input';
import Select from '../../../components/common/Select';
import { useCompanyResource } from '../useCompanyResource';

import DepartmentPagination from './DepartmentPagination';

interface Props {
  value: string;
  currentLabel?: string | null;
  onChange: (value: string) => void;
}

type Choice = { id: string; name: string; code: string };
const selectionOptions = (
  rows: Choice[],
  value: string,
  selected: Choice | null,
  currentLabel?: string | null
) => {
  const selectedRow =
    rows.find((row) => row.id === value) ?? (selected?.id === value ? selected : null);
  const options = rows.map((row) => ({ value: row.id, label: `${row.name} (${row.code})` }));
  if (value && !rows.some((row) => row.id === value)) {
    options.unshift({
      value,
      label: selectedRow
        ? `${selectedRow.name} (${selectedRow.code})`
        : currentLabel || 'Current department',
    });
  }
  return options;
};

const EmployeeDepartmentPicker = ({ value, currentLabel, onChange }: Props) => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Choice | null>(null);
  const resource = useCompanyResource(EmployeeDepartmentReferencesDocument, {
    page: { page, perPage: 25 },
    search: search.trim() || null,
  });
  const rows = resource.data?.employeeDepartmentReferences.nodes ?? [];
  const options = selectionOptions(rows, value, selected, currentLabel);
  return (
    <div className="space-y-2">
      <Input
        label="Find department"
        value={search}
        maxLength={255}
        fullWidth
        onChange={(event) => {
          setSearch(event.target.value);
          setPage(1);
        }}
      />
      <Select
        label="Department"
        value={value}
        fullWidth
        onChange={(event) => {
          setSelected(rows.find((row) => row.id === event.target.value) ?? null);
          onChange(event.target.value);
        }}
        options={[{ value: '', label: 'None' }, ...options]}
      />
      {resource.loading ? <p role="status">Loading departments...</p> : null}
      {resource.error ? (
        <FeedbackToast
          variant="error"
          action={
            <Button type="button" onClick={resource.reload}>
              Retry departments
            </Button>
          }
        >
          {resource.error}
        </FeedbackToast>
      ) : null}
      <DepartmentPagination
        info={resource.data?.employeeDepartmentReferences.pageInfo}
        loading={resource.loading}
        page={page}
        onPage={setPage}
        label="Employee department pages"
      />
    </div>
  );
};

export default EmployeeDepartmentPicker;
