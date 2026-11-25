import OrganizationSession from './OrganizationSession';
import OrganizationWorkspaceShell from './OrganizationWorkspaceShell';

const OrganizationWorkspacePage = () => (
  <OrganizationSession page="work">
    {(session) => <OrganizationWorkspaceShell session={session} />}
  </OrganizationSession>
);

export default OrganizationWorkspacePage;
