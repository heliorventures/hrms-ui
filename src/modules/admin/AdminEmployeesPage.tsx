import { useCallback, useEffect, useMemo, useState } from 'react';

import { ClientOpsAdminOrgLabelsDocument } from '../../api/graphql/graphql';
import { OrganizationEmployeeAdminListDocument as ClientOpsAdminEmployeesWithLoginDocument } from '../../api/organization-employee/graphql';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import FeedbackToast from '../../components/common/FeedbackToast';
import PageHeader from '../../components/common/PageHeader';
import PageInformation from '../../components/common/PageInformation';
import Table from '../../components/common/Table';
import { useFeedbackState } from '../../hooks/useFeedbackState';
import { useGraphClient } from '../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../utils/graphqlUserMessage';
import { employeeManagerName } from '../organization/employeeManagerPresentation';

import CreateEmployeeModal from './components/CreateEmployeeModal';
import EmployeeCodePolicyPanel from './components/EmployeeCodePolicyPanel';
import EditEmployeeModal, { type EditEmployeeRow } from './components/EditEmployeeModal';
import EmployeeExportButton from './components/EmployeeExportButton';

interface EmployeeRow {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  status: string;
  employmentType?: string | null;
  dateOfJoining: string;
  departmentId?: string | null;
  designationId?: string | null;
  reportingManagerId?: string | null;
  userId?: string | null;
  departmentName?: string | null;
  designationTitle?: string | null;
  linkedUserEmail?: string | null;
  linkedUserUsername?: string | null;
  reportingManagerName?: string | null;
  reportingManagerOrganizationManaged: boolean;
  reportingManagerPrincipalId?: string | null;
  reportingManagerTenantId?: string | null;
}

interface EmployeesData {
  employees: EmployeeRow[];
}

const AdminEmployeesPage = () => {
  const client = useGraphClient('client');
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useFeedbackState<string | null>(null, 'error');
  const [createOpen, setCreateOpen] = useState(false);
  const [editRow, setEditRow] = useState<EditEmployeeRow | null>(null);
  const [deptNames, setDeptNames] = useState<Record<string, string>>({});
  const [desigTitles, setDesigTitles] = useState<Record<string, string>>({});

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await client.request<EmployeesData>(ClientOpsAdminEmployeesWithLoginDocument, {
        limit: 100,
      });
      setEmployees(result.employees ?? []);
    } catch (e) {
      setError(graphQlUserMessage(e));
    } finally {
      setLoading(false);
    }
  }, [client, setError]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const o = await client.request<{
          departments: { id: string; name: string }[];
          designations: { id: string; title: string }[];
        }>(ClientOpsAdminOrgLabelsDocument, { dlim: 100, glim: 100 });
        if (cancelled) return;
        const d: Record<string, string> = {};
        o.departments?.forEach((x) => {
          d[x.id] = x.name;
        });
        const g: Record<string, string> = {};
        o.designations?.forEach((x) => {
          g[x.id] = x.title;
        });
        setDeptNames(d);
        setDesigTitles(g);
      } catch {
        /* list still shows raw ids */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client]);

  const nameById = useMemo(() => {
    const m = new Map<string, string>();
    employees.forEach((e) => m.set(e.id, e.fullName));
    return m;
  }, [employees]);

  const columns = useMemo(
    () => [
      {
        key: 'employeeCode',
        label: 'Employee ID',
      },
      {
        key: 'fullName',
        label: 'Name',
      },
      {
        key: 'reportingManagerId',
        label: 'Reports To',
        render: (row: EmployeeRow) =>
          row.reportingManagerOrganizationManaged
            ? employeeManagerName(row)
            : row.reportingManagerName ||
              (row.reportingManagerId && nameById.get(row.reportingManagerId)) ||
              row.reportingManagerId ||
              '—',
      },
      {
        key: 'userId',
        label: 'Username',
        render: (employee: EmployeeRow) =>
          employee.linkedUserUsername ?? employee.linkedUserEmail ?? employee.userId ?? '—',
      },
      {
        key: 'departmentId',
        label: 'Department',
        render: (employee: EmployeeRow) =>
          employee.departmentName ||
          (employee.departmentId && deptNames[employee.departmentId]) ||
          employee.departmentId ||
          '—',
      },
      {
        key: 'designationId',
        label: 'Designation',
        render: (employee: EmployeeRow) =>
          employee.designationTitle ||
          (employee.designationId && desigTitles[employee.designationId]) ||
          employee.designationId ||
          '—',
      },
      {
        key: 'dateOfJoining',
        label: 'Joining Date',
        render: (employee: EmployeeRow) =>
          new Date(employee.dateOfJoining).toLocaleDateString('en-IN'),
      },
      {
        key: 'status',
        label: 'Status',
        render: (employee: EmployeeRow) => (
          <Badge variant={employee.status.toLowerCase() === 'active' ? 'success' : 'neutral'}>
            {employee.status}
          </Badge>
        ),
      },
      {
        key: 'actions',
        label: 'Actions',
        render: (row: EmployeeRow) => (
          <Button
            size="sm"
            variant="outline"
            data-tour-anchor="employees.edit-trigger"
            onClick={() => {
              setEditRow(row);
            }}
          >
            Edit
          </Button>
        ),
      },
    ],
    [deptNames, desigTitles, nameById]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Employee Management"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <EmployeeExportButton />
            <Button data-tour-anchor="employees.add-trigger" onClick={() => setCreateOpen(true)}>
              Add Employee
            </Button>
          </div>
        }
      />

      {error && (
        <>
          <FeedbackToast variant={'error'} messageKey={error}>
            {error}
          </FeedbackToast>
        </>
      )}

      <EmployeeCodePolicyPanel />
      <Card>
        {loading ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading Employees...</p>
        ) : employees.length > 0 ? (
          <div data-tour-anchor="employees.list">
            <Table data={employees} columns={columns} keyExtractor={(employee) => employee.id} />
          </div>
        ) : (
          <p className="text-sm text-gray-500 dark:text-gray-400">No Employees Found</p>
        )}
      </Card>

      <PageInformation title="Employee management">
        <Card title="Admin Notes">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Add and edit employees with their organization assignments and reporting manager.
            Employee codes stay fixed after creation. Joining date corrections follow company lifecycle controls.
          </p>
        </Card>
      </PageInformation>

      <CreateEmployeeModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => void refetch()}
      />
      <EditEmployeeModal
        isOpen={editRow !== null}
        employee={editRow}
        onClose={() => {
          setEditRow(null);
        }}
        onUpdated={() => void refetch()}
      />
    </div>
  );
};

export default AdminEmployeesPage;
