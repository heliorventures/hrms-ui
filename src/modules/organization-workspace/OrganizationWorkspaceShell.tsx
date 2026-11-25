import Card from '../../components/common/Card';
import PageTabs, { PageTabPanel } from '../../components/common/PageTabs';
import Select from '../../components/common/Select';

import { companyBusinessReady } from './organizationCompanyLifecycle';
import OrganizationHrAdministration from './OrganizationHrAdministration';
import OrganizationManagerRecords from './OrganizationManagerRecords';
import type { OrganizationSection } from './organizationPageModel';
import OrganizationPayroll from './OrganizationPayroll';
import OrganizationPendingRecovery from './OrganizationPendingRecovery';
import OrganizationReporting from './OrganizationReporting';
import { organizationScopeKey, type OrganizationScope } from './organizationTypes';
import type { OrganizationSessionState } from './useOrganizationSession';

const WorkspaceTaskContent = ({
  scope,
  task,
}: {
  scope: OrganizationScope;
  task: OrganizationSection;
}) => {
  switch (task) {
    case 'hr':
      return <OrganizationHrAdministration scope={scope} />;
    case 'payroll':
      return <OrganizationPayroll scope={scope} />;
    case 'progress':
    case 'history':
      return <OrganizationReporting scope={scope} mode={task} />;
    case 'inbox':
    case 'team':
      return <OrganizationManagerRecords scope={scope} mode={task} />;
    default:
      return null;
  }
};

const OrganizationWorkspaceShell = ({ session }: { session: OrganizationSessionState }) => {
  const { scope, sections, location, setSection, setCompany } = session;
  if (!scope) return null;
  const task = sections.find((item) => item.value === location.section);
  if (!task)
    return (
      <Card>
        <p>No organization tasks are granted to this identity.</p>
      </Card>
    );
  return (
    <>
      <Card>
        <Select
          fullWidth
          label="Business target company"
          value={scope.company?.membershipId ?? ''}
          onChange={(event) => setCompany(event.target.value)}
          options={[
            { value: '', label: 'All authorized companies / select a target for actions' },
            ...scope.companies.filter(companyBusinessReady).map((item) => ({
              value: item.membershipId,
              label: item.name,
            })),
          ]}
        />
      </Card>
      <div data-tour-anchor="organization-page-sections">
        <PageTabs
          tabs={sections.map((item) => ({ id: item.value, label: item.label }))}
          value={task.value}
          onValueChange={setSection}
        />
      </div>
      <OrganizationPendingRecovery scope={scope}>
        <PageTabPanel id={task.value} activeTab={task.value}>
          <WorkspaceTaskContent
            key={`${organizationScopeKey(scope)}|${task.value}`}
            scope={scope}
            task={task.value}
          />
        </PageTabPanel>
      </OrganizationPendingRecovery>
    </>
  );
};

export default OrganizationWorkspaceShell;
