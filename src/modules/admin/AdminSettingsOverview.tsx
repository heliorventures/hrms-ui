import { ClientOpsAdminSettingsEmployeesDocument } from '../../api/graphql/graphql';
import { PERMISSIONS } from '../../auth/permissions';
import { createPermissionService } from '../../auth/permissionService';
import Badge from '../../components/common/Badge';
import Card from '../../components/common/Card';
import FeedbackToast from '../../components/common/FeedbackToast';
import PageInformation from '../../components/common/PageInformation';
import Table from '../../components/common/Table';
import { useAuth } from '../../contexts/AuthContext';

import { useCompanyResource } from './useCompanyResource';

type EmployeeRow = {
  id: string;
  status: string;
  userId?: string | null;
  employmentType?: string | null;
};

const EmployeeSettingsSnapshot = () => {
  const resource = useCompanyResource(ClientOpsAdminSettingsEmployeesDocument, { limit: 100 });
  const employees = resource.data?.employees ?? [];
  if (resource.loading) return <p role="status">Loading employees...</p>;
  if (resource.error) return <FeedbackToast variant="error">{resource.error}</FeedbackToast>;
  return (
    <div data-tour-anchor="admin.settings.directory-snapshot">
      <Card title="Employee Directory Snapshot">
        {employees.length > 0 ? (
          <Table
            data={employees}
            keyExtractor={(row) => row.id}
            columns={[
              { key: 'employeeCode', label: 'Employee ID' },
              { key: 'fullName', label: 'Name' },
              {
                key: 'userId',
                label: 'Linked User',
                render: (row: EmployeeRow) => row.userId ?? '—',
              },
              {
                key: 'employmentType',
                label: 'Employment',
                render: (row: EmployeeRow) => row.employmentType ?? '—',
              },
              {
                key: 'status',
                label: 'Status',
                render: (row: EmployeeRow) => (
                  <Badge variant={row.status.toLowerCase() === 'active' ? 'success' : 'neutral'}>
                    {row.status}
                  </Badge>
                ),
              },
            ]}
          />
        ) : (
          <p>No employees found.</p>
        )}
      </Card>
    </div>
  );
};

const AdminSettingsOverview = () => {
  const { clientSession } = useAuth();
  const canReadDirectory = createPermissionService(clientSession).canScopedPermission(
    PERMISSIONS.employeeRead,
    ['ALL']
  );
  return (
    <div className="space-y-4">
      {canReadDirectory && <EmployeeSettingsSnapshot />}

      <PageInformation title="Administration notes">
        <Card title="Pending Admin Controls">
          <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
            These controls previously mutated local mock state only. They now remain intentionally
            disabled until real backend mutations are available.
          </p>
          <div className="space-y-3">
            <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Leave Types & Balances
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Needs backend leave-balance queries plus write mutations.
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white">Attendance Override</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Needs attendance override mutation support in the attendance service.
              </p>
            </div>
          </div>
        </Card>
      </PageInformation>
    </div>
  );
};

export default AdminSettingsOverview;
