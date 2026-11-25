import PageInformation from '../../components/common/PageInformation';

import type { OrganizationPage } from './organizationPageModel';

const content = {
  work: [
    'Work across companies using your current organization assignments. Select a company when an action needs an explicit target.',
    'Approvals, team records, progress, payroll, HR administration and history have separate permissions. Setup access does not grant business access.',
    'Pending actions retain their reference. Check their result before retrying; changing sections does not submit them again.',
  ],
  settings: [
    'Companies shows membership and source installation separately. An accepted invitation or saved assignment can still await installation.',
    'Roles defines capabilities. Access assignments binds a person to a role and explicit scope. Reporting relationships defines who manages whom.',
    'Directory lists verified identities and employment links. Activity records configuration changes. Your current metadata authority determines available sections.',
  ],
  access: [
    'Link your source-company login to a verified organization identity. Unlinking removes organization access from this login.',
    'An authorized company administrator can accept invitations for the login company. Identity linking alone does not grant membership or business access.',
  ],
};

const OrganizationPageInformation = ({ page }: { page: OrganizationPage }) => (
  <PageInformation title="Using Organization">
    {content[page].map((text) => (
      <p key={text}>{text}</p>
    ))}
  </PageInformation>
);

export default OrganizationPageInformation;
