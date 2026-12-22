import { createPermissionService } from '../../auth/permissionService';
import PageHeader from '../../components/common/PageHeader';
import PageTabs from '../../components/common/PageTabs';
import { useAuth } from '../../contexts/AuthContext';
import { usePageTabs } from '../../hooks/usePageTabs';

import LearningCataloguePage from './LearningCataloguePage';
import { MyTraining } from './training/MyTraining';
import { TrainingProgrammes } from './training/TrainingProgrammes';
import { TrainingReport } from './training/TrainingReport';

const learningAccess = (session: Parameters<typeof createPermissionService>[0]) => {
  const permissions = createPermissionService(session);
  const manage = permissions.canScopedPermission('learning:manage', ['ALL']);
  const self =
    Boolean(session?.employeeId) && permissions.canScopedPermission('learning:read', ['SELF']);
  const tabs = [
    ...(self ? [{ id: 'my-training', label: 'My training' }] : []),
    ...(manage
      ? [
          { id: 'programmes', label: 'Programmes' },
          { id: 'assignments', label: 'Assignments and progress' },
          { id: 'courses', label: 'Courses' },
          { id: 'skills', label: 'Skills' },
        ]
      : []),
  ];
  return { manage, self, tabs };
};
const LearningPage = () => {
  const { clientSession, tenantId, user } = useAuth();
  const { tabs } = learningAccess(clientSession);
  const { tab, setTab } = usePageTabs(tabs);
  const owner = JSON.stringify([tenantId, user?.id, clientSession?.employeeId]);
  if (tabs.length === 0) return <p>Learning access is unavailable.</p>;
  return (
    <div className="space-y-4" key={owner}>
      <PageHeader title="Learning" />
      <div data-tour-anchor="learning.sections">
        <PageTabs tabs={tabs} value={tab} onValueChange={setTab} />
      </div>
      {tab === 'my-training' && <MyTraining />}
      {tab === 'programmes' && <TrainingProgrammes />}
      {tab === 'assignments' && <TrainingReport />}
      {(tab === 'courses' || tab === 'skills') && <LearningCataloguePage />}
    </div>
  );
};
export default LearningPage;
