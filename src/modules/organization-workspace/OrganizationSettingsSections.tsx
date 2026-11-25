import Card from '../../components/common/Card';

import OrganizationAssignmentsAdmin from './OrganizationAssignmentsAdmin';
import OrganizationAuditActivity from './OrganizationAuditActivity';
import OrganizationCompaniesAdmin from './OrganizationCompaniesAdmin';
import OrganizationDirectoryAdmin from './OrganizationDirectoryAdmin';
import { organizationPageSections, type OrganizationSection } from './organizationPageModel';
import OrganizationRelationships from './OrganizationRelationships';
import OrganizationRolesAdmin from './OrganizationRolesAdmin';
import type { OrganizationScope } from './organizationTypes';

const OrganizationSettingsSections = ({
  scope,
  section,
}: {
  scope: OrganizationScope;
  section: OrganizationSection | null;
}) => {
  const permitted = organizationPageSections('settings', {
    sourceReady: scope.sourceReady,
    page: 'settings',
    workspaces: [scope.organization],
    companiesByOrganization: {},
  });
  if (!permitted.some((item) => item.value === section))
    return (
      <Card>
        <p>This section is not available with your current organization access.</p>
      </Card>
    );
  switch (section) {
    case 'companies':
      return <OrganizationCompaniesAdmin scope={scope} />;
    case 'roles':
      return <OrganizationRolesAdmin scope={scope} />;
    case 'assignments':
      return <OrganizationAssignmentsAdmin scope={scope} />;
    case 'directory':
      return <OrganizationDirectoryAdmin scope={scope} />;
    case 'relationships':
      return <OrganizationRelationships scope={scope} />;
    case 'activity':
      return <OrganizationAuditActivity scope={scope} />;
    default:
      return null;
  }
};

export default OrganizationSettingsSections;
