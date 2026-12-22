import { lazy, Suspense } from 'react';

import { PERMISSIONS } from '../../auth/permissions';
import { authorizationStateKey, createPermissionService } from '../../auth/permissionService';
import PageHeader from '../../components/common/PageHeader';
import PageTabs, { PageTabPanel } from '../../components/common/PageTabs';
import { useAuth } from '../../contexts/AuthContext';
import { usePageTabs } from '../../hooks/usePageTabs';

import { canManageDepartments } from './departments/departmentAccess';
import { canViewEmail } from './email/emailSettingsModel';

const Overview = lazy(() => import('./AdminSettingsOverview'));
const EmailSettings = lazy(() => import('./email/EmailSettingsPanel'));
const Departments = lazy(() => import('./departments/DepartmentsPanel'));
const SessionPolicy = lazy(() => import('./session-policy/SessionPolicyPanel'));
const ProbationPolicy = lazy(() => import('./probation/ProbationPolicyPanel'));

const settingsTabs = (access: ReturnType<typeof createPermissionService>) => [
  ...(access.canScopedPermission(PERMISSIONS.employeeProbationManage, ['ALL'])
    ? [{ id: 'probation', label: 'Probation' }]
    : []),
  ...(access.canScopedPermission(PERMISSIONS.roleManage, ['ALL'])
    ? [{ id: 'administration', label: 'Administration' }]
    : []),
  ...(canViewEmail(access) ? [{ id: 'email', label: 'Email' }] : []),
  ...(canManageDepartments(access) ? [{ id: 'departments', label: 'Departments' }] : []),
  ...(access.canScopedPermission(PERMISSIONS.sessionPolicyConfigure, ['ALL'])
    ? [{ id: 'sessions', label: 'Sessions' }]
    : []),
];

const AdminSettingsPage = () => {
  const { tenantId, user, clientSession } = useAuth();
  const access = createPermissionService(clientSession);
  const tabs = settingsTabs(access);
  const { tab, setTab } = usePageTabs(tabs);
  const owner = JSON.stringify([tenantId, user?.id, authorizationStateKey(clientSession)]);
  return (
    <div className="space-y-4">
      <PageHeader title="Company settings" />
      {tabs.length ? (
        <>
          <PageTabs tabs={tabs} value={tab} onValueChange={setTab} />
          <Suspense fallback={<p role="status">Loading settings...</p>}>
            {tab === 'probation' && (
              <PageTabPanel id="probation" activeTab={tab}>
                <ProbationPolicy key={owner} />
              </PageTabPanel>
            )}
            {tab === 'sessions' && (
              <PageTabPanel id="sessions" activeTab={tab}>
                <SessionPolicy key={owner} />
              </PageTabPanel>
            )}
            {tab === 'departments' && (
              <PageTabPanel id="departments" activeTab={tab}>
                <Departments key={owner} />
              </PageTabPanel>
            )}
            {tab === 'administration' && (
              <PageTabPanel id="administration" activeTab={tab}>
                <Overview key={owner} />
              </PageTabPanel>
            )}
            {tab === 'email' && (
              <PageTabPanel id="email" activeTab={tab}>
                <EmailSettings key={owner} />
              </PageTabPanel>
            )}
          </Suspense>
        </>
      ) : (
        <p>Company settings access is required.</p>
      )}
    </div>
  );
};

export default AdminSettingsPage;
