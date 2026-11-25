import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import {
  OrganizationCompaniesDocument,
  OrganizationWorkspacesDocument,
} from '../../api/organization/graphql';

import { organizationCommandTransport } from './organizationApi';
import { companyBusinessReady } from './organizationCompanyLifecycle';
import { publishOrganizationNavigation } from './organizationNavigationStore';
import {
  organizationPageSections,
  resolveOrganizationLocation,
  type OrganizationPage,
} from './organizationPageModel';
import type {
  OrganizationClientScope,
  OrganizationCommands,
  OrganizationCompany,
  OrganizationScope,
  OrganizationWorkspace,
} from './organizationTypes';
import { useOrganizationCommands } from './useOrganizationCommands';
import { useOrganizationQuery } from './useOrganizationQuery';
import { useOrganizationRevalidation } from './useOrganizationRevalidation';

export const organizationPagePath = (page: OrganizationPage) => {
  if (page === 'settings') return '/organization-settings';
  return page === 'access' ? '/organization-access' : '/organization-workspace';
};

function useCanonicalLocation(
  ready: boolean,
  page: OrganizationPage,
  location: ReturnType<typeof resolveOrganizationLocation>,
  search: string
) {
  const navigate = useNavigate();
  const [, setSearchParams] = useSearchParams();
  useEffect(() => {
    if (!ready) return;
    if (location.page !== page) {
      void navigate(
        { pathname: organizationPagePath(location.page), search: location.replaceSearch ?? search },
        { replace: true }
      );
    } else if (location.replaceSearch !== null) {
      setSearchParams(location.replaceSearch, { replace: true });
    }
  }, [ready, page, location.page, location.replaceSearch, search, navigate, setSearchParams]);
}

function sessionReady(
  page: OrganizationPage,
  sourceReady: boolean,
  workspaces: OrganizationWorkspace[] | null,
  organization: OrganizationWorkspace | null,
  companies: OrganizationCompany[] | null
) {
  return (
    sourceReady &&
    (page === 'access' || (workspaces !== null && (organization === null || companies !== null)))
  );
}

interface ScopeInput {
  access: OrganizationClientScope;
  organization: OrganizationWorkspace | null;
  companies: OrganizationCompany[] | null;
  commands: OrganizationCommands;
  refreshAccess: () => void;
  location: ReturnType<typeof resolveOrganizationLocation>;
  ready: boolean;
}

function sessionScope({
  access,
  organization,
  companies,
  commands,
  refreshAccess,
  location,
  ready,
}: ScopeInput): OrganizationScope | null {
  if (!ready || !organization) return null;
  return {
    ...access,
    organization,
    companies: companies ?? [],
    company: companies?.find((item) => item.membershipId === location.companyId) ?? null,
    commands,
    refreshAccess,
  };
}

function useNavigationDiscovery(
  page: OrganizationPage,
  ownerKey: string,
  workspaces: OrganizationWorkspace[] | null
) {
  useEffect(() => {
    if (page !== 'access') publishOrganizationNavigation(ownerKey, workspaces ?? []);
  }, [ownerKey, page, workspaces]);
}

const canonicalLocation = (
  page: OrganizationPage,
  location: ReturnType<typeof resolveOrganizationLocation>
) => location.page === page && location.replaceSearch === null;

export function useOrganizationSession(page: OrganizationPage, access: OrganizationClientScope) {
  const [params, setParams] = useSearchParams();
  const search = params.toString() ? `?${params.toString()}` : '';
  const workspaces = useOrganizationQuery(
    access.sourceReady && page !== 'access' ? `${access.ownerKey}|workspaces` : null,
    async () => (await access.client.request(OrganizationWorkspacesDocument)).organizationWorkspaces
  );
  const commands = useOrganizationCommands(
    access.ownerKey,
    organizationCommandTransport(access.client, workspaces.refresh)
  );
  const available = workspaces.data ?? [];
  const preliminary = {
    sourceReady: access.sourceReady,
    page,
    workspaces: available,
    companiesByOrganization: {},
  };
  const selectedId = resolveOrganizationLocation(search, preliminary).organizationId;
  const organization = available.find((item) => item.id === selectedId) ?? null;
  const companies = useOrganizationQuery(
    organization ? `${access.ownerKey}|${organization.id}|${organization.version}|companies` : null,
    async () =>
      (
        await access.client.request(OrganizationCompaniesDocument, {
          organizationId: organization?.id ?? '',
        })
      ).organizationCompanies
  );
  const pageAccess = {
    ...preliminary,
    workspaces: organization ? [organization] : [],
    companiesByOrganization: organization ? { [organization.id]: companies.data ?? [] } : {},
  };
  const location = resolveOrganizationLocation(search, pageAccess);
  const ready = sessionReady(
    page,
    access.sourceReady,
    workspaces.data,
    organization,
    companies.data
  );
  const scope = sessionScope({
    access,
    organization,
    companies: companies.data,
    commands,
    refreshAccess: workspaces.refresh,
    location,
    ready,
  });
  const { retainOrganizations, retainCompanies, reset } = commands;
  useEffect(() => {
    if (workspaces.data) retainOrganizations(workspaces.data.map((item) => item.id));
    if (workspaces.denied) reset();
  }, [workspaces.data, workspaces.denied, retainOrganizations, reset]);
  useNavigationDiscovery(page, access.ownerKey, workspaces.data);
  useEffect(() => {
    if (organization && companies.data) retainCompanies(organization.id, companies.data);
  }, [organization, companies.data, retainCompanies]);
  useOrganizationRevalidation(workspaces.refresh);
  useCanonicalLocation(ready, page, location, search);
  const sections = organizationPageSections(location.page, pageAccess);
  const update = (key: string, value: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        next.delete('task');
        next.delete('tab');
        if (key === 'organization') {
          next.delete('company');
          next.delete('section');
        }
        return next;
      },
      { preventScrollReset: true }
    );
  return {
    access,
    workspaces,
    companies,
    commands,
    organization,
    scope,
    ready,
    canonical: canonicalLocation(page, location),
    location,
    sections,
    setOrganization: (id: string) => {
      if (available.some((item) => item.id === id)) update('organization', id);
    },
    setSection: (section: string) => {
      if (sections.some((item) => item.value === section)) update('section', section);
    },
    setCompany: (id: string) => {
      if (
        page === 'work' &&
        (id === '' ||
          companies.data?.some((item) => item.membershipId === id && companyBusinessReady(item)))
      )
        update('company', id);
    },
  };
}

export type OrganizationSessionState = ReturnType<typeof useOrganizationSession>;
