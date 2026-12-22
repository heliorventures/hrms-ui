import type { AppChildRoute } from './routeTypes';

export const ORGANIZATION_ROUTES: AppChildRoute[] = [
  {
    kind: 'page',
    path: 'probation/reviews',
    title: 'Probation reviews',
    tenantPath: '/probation/reviews',
    load: () => import('../modules/organization/probation/ProbationReviewPage'),
  },
  {
    kind: 'page',
    path: 'organization-settings',
    title: 'Organization settings',
    tenantPath: '/organization-settings',
    load: () => import('../modules/organization-workspace/OrganizationSettingsPage'),
  },
  {
    kind: 'page',
    path: 'organization-access',
    title: 'My organization access',
    tenantPath: '/organization-access',
    load: () => import('../modules/organization-workspace/OrganizationAccessPage'),
  },
  {
    kind: 'page',
    path: 'organization-workspace',
    title: 'Organization workspace',
    tenantPath: '/organization-workspace',
    load: () => import('../modules/organization-workspace/OrganizationWorkspacePage'),
  },
];
