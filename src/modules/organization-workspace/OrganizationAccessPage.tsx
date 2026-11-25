import OrganizationIdentityCard from './OrganizationIdentityCard';
import OrganizationInvitationsCard from './OrganizationInvitationsCard';
import OrganizationSession from './OrganizationSession';

const OrganizationAccessPage = () => (
  <OrganizationSession page="access">
    {(session) => (
      <>
        <OrganizationInvitationsCard
          access={session.access}
          refreshAccess={session.workspaces.refresh}
        />
        <OrganizationIdentityCard
          access={session.access}
          refreshAccess={() => {
            session.commands.reset();
            session.workspaces.refresh();
          }}
        />
      </>
    )}
  </OrganizationSession>
);

export default OrganizationAccessPage;
