import { useMemo, useState } from 'react';

import { authorizationStateKey } from '../../auth/permissionService';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import PageHeader from '../../components/common/PageHeader';
import PageNotice from '../../components/common/PageNotice';
import { useAuth } from '../../contexts/AuthContext';
import { useGraphClient } from '../../hooks/useGraphClient';

import EmployeeDirectoryBrowser from './employee-directory/EmployeeDirectoryBrowser';
import { matchesDirectorySearch } from './employee-directory/employeeDirectoryModel';
import {
  useEmployeeDirectory,
  type DirectorySort,
} from './employee-directory/useEmployeeDirectory';

const EmployeeDirectoryView = ({ ownerKey }: { ownerKey: string }) => {
  const client = useGraphClient('client');
  const [sort, setSort] = useState<DirectorySort>('DOJ_ASC');
  const query = useEmployeeDirectory(client, ownerKey, sort);
  const [search, setSearch] = useState('');
  const rows = useMemo(
    () => query.data?.rows.filter((employee) => matchesDirectorySearch(employee, search)) ?? [],
    [query.data, search]
  );
  const loading = query.phase === 'initial-loading';
  return (
    <div className="space-y-3">
      <PageHeader
        title="Employee Directory"
        description="Search work identities, choose a card to see work details, or open the employee profile. Use arrow keys to move between cards and Enter or Space to select."
      />
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full sm:max-w-md sm:flex-1">
          <Input
            aria-label="Search employees"
            data-tour-anchor="organization-employees-search"
            type="search"
            placeholder="Name, employee code, role or department…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            fullWidth
          />
        </div>
        <span className="text-xs tabular-nums text-content-muted">{rows.length} employees</span>
        <label className="text-sm">
          Date of joining order
          <select
            aria-label="Date of joining order"
            value={sort}
            onChange={(event) =>
              setSort(event.target.value === 'DOJ_DESC' ? 'DOJ_DESC' : 'DOJ_ASC')
            }
            className="ml-2 rounded border border-line bg-surface p-2"
          >
            <option value="DOJ_ASC">Oldest first</option>
            <option value="DOJ_DESC">Newest first</option>
          </select>
        </label>
        <Button
          size="sm"
          variant="quiet"
          busy={query.phase === 'refreshing'}
          onClick={() => void query.refresh()}
          className="ml-auto"
        >
          Refresh
        </Button>
      </div>
      {query.error && (
        <PageNotice
          messageKey={query.error}
          variant="error"
          title={query.data ? 'Directory refresh failed' : 'Employee directory could not be loaded'}
        >
          {query.error}
        </PageNotice>
      )}
      {query.data?.warning && (
        <PageNotice
          variant="warning"
          title="Directory is incomplete"
          messageKey={query.data.warning}
        >
          {query.data.warning}
        </PageNotice>
      )}
      {loading && (
        <p role="status" className="py-4 text-sm text-content-muted">
          Loading employees…
        </p>
      )}
      {!loading && rows.length > 0 && <EmployeeDirectoryBrowser key={ownerKey} rows={rows} />}
      {!loading && !query.error && rows.length === 0 && (
        <p role="status" className="py-4 text-sm text-content-muted">
          {search.trim()
            ? 'No employees match your search. Try a different term.'
            : 'No employees found.'}
        </p>
      )}
    </div>
  );
};

const OrganizationEmployeesPage = () => {
  const { clientSession } = useAuth();
  const ownerKey = authorizationStateKey(clientSession);
  return <EmployeeDirectoryView key={ownerKey} ownerKey={ownerKey} />;
};
export default OrganizationEmployeesPage;
