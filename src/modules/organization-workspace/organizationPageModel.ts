import { companyBusinessReady } from './organizationCompanyLifecycle';
import { organizationTasks } from './organizationTasks';
import type { OrganizationCompany, OrganizationWorkspace } from './organizationTypes';

export type OrganizationPage = 'work' | 'settings' | 'access';
export type OrganizationSection =
  | 'inbox'
  | 'team'
  | 'progress'
  | 'payroll'
  | 'hr'
  | 'history'
  | 'companies'
  | 'roles'
  | 'assignments'
  | 'relationships'
  | 'directory'
  | 'activity';

export interface OrganizationPageAccess {
  sourceReady: boolean;
  page: OrganizationPage;
  workspaces: readonly OrganizationWorkspace[];
  companiesByOrganization: Readonly<Record<string, readonly OrganizationCompany[]>>;
}

export interface SectionOption {
  value: OrganizationSection;
  label: string;
}

export interface OrganizationLocation {
  organizationId: string | null;
  companyId: string | null;
  page: OrganizationPage;
  section: OrganizationSection | null;
  replaceSearch: string | null;
}

const workLabels: Partial<Record<OrganizationSection, string>> = {
  inbox: 'Approvals',
  team: 'My team',
  payroll: 'Payroll',
  hr: 'HR administration',
  history: 'History',
};

const first = <T>(values: readonly T[]): T | undefined =>
  values.length > 0 ? values[0] : undefined;

const settingsSections = (organization: OrganizationWorkspace): SectionOption[] => [
  ...(organization.canManage ? [{ value: 'companies' as const, label: 'Companies' }] : []),
  ...(organization.canManage || organization.canDelegate
    ? [{ value: 'roles' as const, label: 'Roles' }]
    : []),
  ...(organization.canDelegate
    ? [{ value: 'assignments' as const, label: 'Access assignments' }]
    : []),
  ...(organization.canManage
    ? [{ value: 'relationships' as const, label: 'Reporting relationships' }]
    : []),
  ...(organization.canManage || organization.canDelegate
    ? [{ value: 'directory' as const, label: 'Directory' }]
    : []),
  ...(organization.canManage ? [{ value: 'activity' as const, label: 'Activity' }] : []),
];

/** Pass only the selected workspace when rendering its section navigation. */
export function organizationPageSections(
  page: OrganizationPage,
  access: OrganizationPageAccess
): SectionOption[] {
  const organization = first(access.workspaces);
  if (!access.sourceReady || !organization || page === 'access') return [];
  if (page === 'settings') return settingsSections(organization);
  const companies = access.companiesByOrganization[organization.id] ?? [];
  return organizationTasks(organization, companies.filter(companyBusinessReady)).map((task) => ({
    value: task.value,
    label: workLabels[task.value] ?? task.label,
  }));
}

function validId(value: string | null): string | null {
  if (!value || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value)) return null;
  const normalized = value.toLowerCase();
  return normalized === '00000000-0000-0000-0000-000000000000' ? null : normalized;
}

function selectOrganization(params: URLSearchParams, access: OrganizationPageAccess) {
  if (!access.sourceReady || access.page === 'access') return undefined;
  const requested = validId(params.get('organization'));
  return requested
    ? access.workspaces.find((item) => item.id === requested)
    : first(access.workspaces);
}

function requestedLocation(params: URLSearchParams, access: OrganizationPageAccess) {
  const requested = params.get('section') ?? params.get('task') ?? params.get('tab');
  const organization = first(access.workspaces);
  const canConfigure = organization?.canManage || organization?.canDelegate;
  if (access.page === 'work' && requested === 'administration' && canConfigure)
    return { page: 'settings' as const, requested: params.get('tab') ?? 'companies' };
  return { page: access.page, requested };
}

function canonicalSearch(
  params: URLSearchParams,
  location: Omit<OrganizationLocation, 'replaceSearch'>
) {
  const result = new URLSearchParams(params);
  result.delete('tab');
  result.delete('task');
  // Preserve unrelated filters and the relative order of existing recognized keys.
  const entries: [string, string | null][] = [
    ['organization', location.organizationId],
    ['company', location.companyId],
    ['section', location.section],
  ];
  for (const [key, value] of entries) {
    if (value) result.set(key, value);
    else result.delete(key);
  }
  const text = result.toString();
  return text ? `?${text}` : '';
}

export function resolveOrganizationLocation(
  search: string,
  access: OrganizationPageAccess
): OrganizationLocation {
  const params = new URLSearchParams(search);
  const organization = selectOrganization(params, access);
  const scoped = { ...access, workspaces: organization ? [organization] : [] };
  const requested = requestedLocation(params, scoped);
  const sections = organizationPageSections(requested.page, scoped);
  const section = sections.find((item) => item.value === requested.requested) ?? first(sections);
  const companyId = validId(params.get('company'));
  const companies = organization ? (access.companiesByOrganization[organization.id] ?? []) : [];
  const company = companies.find(
    (item) => item.membershipId === companyId && companyBusinessReady(item)
  );
  const location = {
    organizationId: organization?.id ?? null,
    companyId: requested.page === 'work' ? (company?.membershipId ?? null) : null,
    page: requested.page,
    section: section?.value ?? null,
  };
  const canonical = canonicalSearch(params, location);
  return { ...location, replaceSearch: canonical === search ? null : canonical };
}
