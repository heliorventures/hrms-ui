import { useState } from 'react';

import {
  CompanyDepartmentsDocument,
  type CompanyDepartmentsQuery,
} from '../../../api/departments/graphql';
import Button from '../../../components/common/Button';
import FeedbackToast from '../../../components/common/FeedbackToast';
import Input from '../../../components/common/Input';
import Select from '../../../components/common/Select';
import { useCompanyResource } from '../useCompanyResource';

import DepartmentPagination from './DepartmentPagination';

export type DepartmentChoice = CompanyDepartmentsQuery['companyDepartments']['nodes'][number];
interface Props {
  selected: DepartmentChoice | null;
  onSelect: (department: DepartmentChoice | null) => void;
  disabled: boolean;
}
const parentChoices = (rows: DepartmentChoice[], selected: DepartmentChoice | null) =>
  selected && !rows.some((row) => row.id === selected.id) ? [selected, ...rows] : rows;

const DepartmentParentPicker = ({ selected, onSelect, disabled }: Props) => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const resource = useCompanyResource(CompanyDepartmentsDocument, {
    page: { page, perPage: 25 },
    search: search.trim() || null,
  });
  const rows = resource.data?.companyDepartments.nodes ?? [];
  const options = parentChoices(rows, selected);
  return (
    <fieldset className="space-y-2" disabled={disabled}>
      <legend className="text-sm font-medium">Parent department (optional)</legend>
      <Input
        label="Find parent department"
        value={search}
        maxLength={255}
        fullWidth
        onChange={(event) => {
          setSearch(event.target.value);
          setPage(1);
        }}
      />
      <Select
        label="Parent department"
        value={selected?.id ?? ''}
        disabled={disabled || resource.loading || !!resource.error}
        onChange={(event) => onSelect(options.find((row) => row.id === event.target.value) ?? null)}
        options={[
          { value: '', label: 'No parent department' },
          ...options.map((row) => ({ value: row.id, label: `${row.name} (${row.code})` })),
        ]}
        fullWidth
      />
      {resource.loading ? <p role="status">Loading parent departments...</p> : null}
      {resource.error ? (
        <FeedbackToast
          variant="error"
          action={
            <Button type="button" onClick={resource.reload}>
              Retry parent departments
            </Button>
          }
        >
          {resource.error}
        </FeedbackToast>
      ) : null}
      <DepartmentPagination
        info={resource.data?.companyDepartments.pageInfo}
        loading={disabled || resource.loading}
        page={page}
        onPage={setPage}
        label="Parent department pages"
      />
    </fieldset>
  );
};
export default DepartmentParentPicker;
