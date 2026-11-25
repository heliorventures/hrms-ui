import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Select from '../../components/common/Select';

import { OrganizationAccessContext } from './organizationAccessContext';
import OrganizationCommandJournal from './OrganizationCommandJournal';
import { organizationEnabled } from './organizationFeature';
import OrganizationPageInformation from './OrganizationPageInformation';
import type { OrganizationPage } from './organizationPageModel';
import OrganizationQueryState from './OrganizationQueryState';
import type { OrganizationClientScope, OrganizationWorkspace } from './organizationTypes';
import SourceCompanyLabel from './SourceCompanyLabel';
import { useOrganizationClient } from './useOrganizationClient';
import {
  organizationPagePath,
  useOrganizationSession,
  type OrganizationSessionState,
} from './useOrganizationSession';

const titles = {
  work: 'Organization workspace',
  settings: 'Organization settings',
  access: 'My organization access',
};

interface Props {
  page: OrganizationPage;
  children: (session: OrganizationSessionState) => ReactNode;
}

const OrganizationSiblingLink = ({
  organization,
  page,
}: {
  organization: OrganizationWorkspace | null;
  page: OrganizationPage;
}) => {
  if (!organization || (!organization.canManage && !organization.canDelegate)) return null;
  const target = page === 'settings' ? 'work' : 'settings';
  return (
    <Link
      className="mt-3 inline-block"
      to={`${organizationPagePath(target)}?organization=${organization.id}`}
    >
      {page === 'settings' ? 'Open workspace' : 'Organization settings'}
    </Link>
  );
};

const OrganizationChooser = ({
  session,
  page,
}: {
  session: OrganizationSessionState;
  page: OrganizationPage;
}) => {
  if (page === 'access') return null;
  return (
    <Card>
      <Select
        fullWidth
        label="Organization"
        value={session.organization?.id ?? ''}
        onChange={(event) => session.setOrganization(event.target.value)}
        options={[
          { value: '', label: 'Select an organization' },
          ...(session.workspaces.data ?? []).map((item) => ({ value: item.id, label: item.name })),
        ]}
      />
      <OrganizationSiblingLink organization={session.organization} page={page} />
    </Card>
  );
};

const SessionBody = ({
  session,
  children,
}: {
  session: OrganizationSessionState;
  children: Props['children'];
}) => {
  if (session.ready && !session.canonical)
    return <p role="status">Opening organization section…</p>;
  if (session.scope) return children(session);
  return (
    <Card>
      <p>No active organization assignments are available for this identity.</p>
      <Link to={organizationPagePath('access')}>Review invitations and identity</Link>
    </Card>
  );
};

const SessionContent = ({
  page,
  children,
  access,
}: Props & { access: OrganizationClientScope }) => {
  const session = useOrganizationSession(page, access);
  const query =
    session.workspaces.error || session.workspaces.loading ? session.workspaces : session.companies;
  return (
    <OrganizationAccessContext.Provider value={session.workspaces.refresh}>
      <div className="space-y-4">
        <PageHeader
          title={titles[page]}
          actions={
            <>
              <Link to={organizationPagePath(page === 'access' ? 'work' : 'access')}>
                {page === 'access' ? 'Open workspace' : 'My organization access'}
              </Link>
              <Button variant="outline" onClick={session.workspaces.refresh}>
                Refresh access
              </Button>
            </>
          }
        />
        <OrganizationPageInformation page={page} />
        <SourceCompanyLabel name={access.sourceCompanyName} tenantId={access.sourceCompanyId} />
        <OrganizationChooser session={session} page={page} />
        {session.workspaces.data ? <OrganizationCommandJournal {...session.commands} /> : null}
        {page === 'access' ? (
          children(session)
        ) : (
          <OrganizationQueryState {...query} onRetry={query.refresh}>
            <SessionBody session={session}>{children}</SessionBody>
          </OrganizationQueryState>
        )}
      </div>
    </OrganizationAccessContext.Provider>
  );
};

const OrganizationSession = (props: Props) => {
  const access = useOrganizationClient();
  if (!organizationEnabled())
    return (
      <Card>
        <p>This organization workspace is not enabled.</p>
      </Card>
    );
  if (!access.sourceReady)
    return (
      <Card>
        <p>Sign in to your employment company to open this workspace.</p>
      </Card>
    );
  return <SessionContent key={access.ownerKey} {...props} access={access} />;
};

export default OrganizationSession;
