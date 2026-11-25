import PageTabs, { PageTabPanel } from '../../components/common/PageTabs';

import OrganizationPendingRecovery from './OrganizationPendingRecovery';
import OrganizationSession from './OrganizationSession';
import OrganizationSettingsSections from './OrganizationSettingsSections';
import { organizationScopeKey } from './organizationTypes';

const OrganizationSettingsPage = () => (
  <OrganizationSession page="settings">
    {(session) =>
      session.scope ? (
        <>
          <div data-tour-anchor="organization-page-sections">
            <PageTabs
              tabs={session.sections.map((item) => ({ id: item.value, label: item.label }))}
              value={session.location.section ?? ''}
              onValueChange={session.setSection}
            />
          </div>
          <OrganizationPendingRecovery scope={session.scope}>
            {session.location.section ? (
              <PageTabPanel id={session.location.section} activeTab={session.location.section}>
                <OrganizationSettingsSections
                  key={`${organizationScopeKey(session.scope)}|${session.location.section}`}
                  scope={session.scope}
                  section={session.location.section}
                />
              </PageTabPanel>
            ) : (
              <OrganizationSettingsSections scope={session.scope} section={null} />
            )}
          </OrganizationPendingRecovery>
        </>
      ) : null
    }
  </OrganizationSession>
);

export default OrganizationSettingsPage;
