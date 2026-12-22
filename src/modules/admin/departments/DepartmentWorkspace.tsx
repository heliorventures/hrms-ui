import { useState } from 'react';

import { CompanyDepartmentsDocument } from '../../../api/departments/graphql';
import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import FeedbackToast from '../../../components/common/FeedbackToast';
import Input from '../../../components/common/Input';
import Table from '../../../components/common/Table';
import { useFeedbackState } from '../../../hooks/useFeedbackState';
import { useCompanyResource } from '../useCompanyResource';

import CreateDepartmentDialog from './CreateDepartmentDialog';
import DepartmentPagination from './DepartmentPagination';
import RenameDepartmentDialog from './RenameDepartmentDialog';

const DepartmentWorkspace = () => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<{ id: string; name: string; code: string } | null>(null);
  const [success, setSuccess] = useFeedbackState<string | null>(null, 'success');
  const resource = useCompanyResource(CompanyDepartmentsDocument, {
    page: { page, perPage: 25 },
    search: search.trim() || null,
  });
  const created = () => {
    setOpen(false);
    setSuccess('Department created.');
    setSearch('');
    setPage(1);
    resource.reload();
  };
  return (
    <div className="space-y-4">
      {success ? <FeedbackToast variant="success">{success}</FeedbackToast> : null}
      <Card title="Departments">
        <p className="mb-3 text-sm text-content-muted">
          Create departments for employee assignments. Choose an optional parent to group related
          departments.
        </p>
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <Input
            label="Search departments"
            maxLength={255}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
          <Button
            onClick={() => {
              setSuccess(null);
              setOpen(true);
            }}
          >
            Create department
          </Button>
        </div>
        {resource.error ? (
          <FeedbackToast
            variant="error"
            action={<Button onClick={resource.reload}>Retry departments</Button>}
          >
            {resource.error}
          </FeedbackToast>
        ) : null}
        <Table
          data={resource.data?.companyDepartments.nodes ?? []}
          loading={resource.loading}
          errorMessage={resource.error}
          emptyMessage="No departments found. Create a department or try another search."
          keyExtractor={(row) => row.id}
          columns={[
            { key: 'name', label: 'Department name' },
            { key: 'code', label: 'Code' },
            {
              key: 'actions',
              label: '',
              render: (row) => <Button onClick={() => setEditing(row)}>Edit name</Button>,
            },
          ]}
        />
        <DepartmentPagination
          info={resource.data?.companyDepartments.pageInfo}
          loading={resource.loading}
          page={page}
          onPage={setPage}
          label="Department pages"
        />
      </Card>
      {open ? <CreateDepartmentDialog onClose={() => setOpen(false)} onCreated={created} /> : null}
      {editing ? (
        <RenameDepartmentDialog
          department={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setSuccess('Department renamed.');
            resource.reload();
          }}
        />
      ) : null}
    </div>
  );
};
export default DepartmentWorkspace;
