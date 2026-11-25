import { OrganizationConfigurationKind } from '../../api/organization/graphql';

import OrganizationBindings from './OrganizationBindings';
import OrganizationQueryState from './OrganizationQueryState';
import type { OrganizationScope } from './organizationTypes';
import { useOrganizationConfiguration } from './useOrganizationConfiguration';

const OrganizationAssignmentsAdmin = ({ scope }: { scope: OrganizationScope }) => {
  const roles = useOrganizationConfiguration(scope, OrganizationConfigurationKind.Roles);
  return (
    <OrganizationQueryState {...roles} onRetry={roles.refresh}>
      <OrganizationBindings scope={scope} roles={roles.data?.items ?? []} />
    </OrganizationQueryState>
  );
};

export default OrganizationAssignmentsAdmin;
