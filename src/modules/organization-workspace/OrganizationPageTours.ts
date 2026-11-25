import type { TourDefinition } from '../../guidance/tourTypes';

export const organizationPageTours: TourDefinition[] = [
  {
    id: 'organization-workspace',
    routePaths: ['organization-workspace'],
    steps: [
      {
        id: 'organization-workspace-sections',
        anchor: 'organization-page-sections',
        title: 'Cross-company work',
        body: 'Choose an authorized company and work section. Only your current assignments appear. Open Organization settings for setup, or My organization access for identity and invitations. Information explains each area; no action runs from this tour.',
      },
    ],
  },
  {
    id: 'organization-settings',
    routePaths: ['organization-settings'],
    steps: [
      {
        id: 'organization-settings-sections',
        anchor: 'organization-page-sections',
        title: 'Organization setup',
        body: 'Choose a setup section. Roles defines capabilities; Access assignments grants them to verified people and scopes. Pending installation is separate from active access. Open the workspace for daily work. Only permitted sections appear.',
      },
    ],
  },
  {
    id: 'organization-access',
    routePaths: ['organization-access'],
    steps: [
      {
        id: 'organization-personal-access',
        anchor: null,
        title: 'Your organization identity',
        body: 'Review your source-account identity link and available company invitations. Linking does not grant business permissions. Invitation acceptance uses the login company and current administrator authority; nothing is accepted automatically.',
      },
    ],
  },
];
