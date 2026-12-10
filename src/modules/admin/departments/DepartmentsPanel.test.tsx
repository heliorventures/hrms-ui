// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import {
  CompanyDepartmentsDocument,
  CreateDepartmentDocument,
} from '../../../api/departments/graphql';
import type { ParsedClientSession } from '../../../auth/clientSession';
import AdminSettingsPage from '../AdminSettingsPage';

const fixture = vi.hoisted(() => ({
  request: vi.fn<(document: unknown, variables: Record<string, unknown>) => Promise<unknown>>(),
  auth: {} as { tenantId: string; user: { id: string }; clientSession: ParsedClientSession },
}));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => fixture.auth }));
vi.mock('../../../hooks/useGraphClient', () => ({ useGraphClient: () => fixture }));

const grant = (scope = 'ALL', permission = 'employee:write') => {
  fixture.auth = {
    tenantId: 'company-a',
    user: { id: 'actor' },
    clientSession: {
      permissions: new Set([permission]),
      permissionScopes: { [permission]: scope },
      resourceScopes: {},
      jwtRoles: [],
      persona: 'EMPLOYEE',
      mustChangePassword: false,
    },
  };
};
const pageInfo = {
  totalCount: 1,
  totalPages: 1,
  currentPage: 1,
  perPage: 25,
  hasNextPage: false,
  hasPrevPage: false,
};
const department = { id: 'parent', name: 'Operations', code: 'OPS', parentDepartmentId: null };
const open = () =>
  render(
    <MemoryRouter initialEntries={['/admin/settings?tab=departments']}>
      <AdminSettingsPage />
    </MemoryRouter>
  );

beforeEach(() => {
  grant();
  fixture.request.mockResolvedValue({ companyDepartments: { nodes: [department], pageInfo } });
});
afterEach(() => {
  cleanup();
  fixture.request.mockReset();
});

it('allows company-wide employee managers without exposing other settings tabs', async () => {
  open();
  await screen.findByText('Operations');
  expect(screen.getByRole('tab', { name: 'Departments' })).toBeTruthy();
  expect(screen.queryByRole('tab', { name: 'Administration' })).toBeNull();
  expect(screen.queryByRole('tab', { name: 'Email' })).toBeNull();
});

it.each(['SELF', 'TEAM', 'DEPARTMENT', ''])(
  'denies department management with %s scope',
  (scope) => {
    grant(scope);
    open();
    expect(screen.queryByRole('tab', { name: 'Departments' })).toBeNull();
    expect(fixture.request).not.toHaveBeenCalled();
  }
);

it('submits a real create with selected parent and reloads after success', async () => {
  open();
  await screen.findByText('Operations');
  fireEvent.click(screen.getByRole('button', { name: 'Create department' }));
  fireEvent.change(screen.getByLabelText('Department name'), {
    target: { value: '  Human Resources ' },
  });
  fireEvent.change(screen.getByLabelText('Department code'), { target: { value: ' hr ' } });
  await screen.findByRole('option', { name: 'Operations (OPS)' });
  fireEvent.change(screen.getByLabelText('Parent department'), { target: { value: 'parent' } });
  fixture.request.mockResolvedValueOnce({
    createDepartment: {
      id: 'created',
      name: 'Human Resources',
      code: 'HR',
      parentDepartmentId: 'parent',
    },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save department' }));
  await screen.findByText('Department created.');
  expect(
    fixture.request.mock.calls.some(
      ([, variables]) =>
        JSON.stringify(variables) ===
        JSON.stringify({
          input: { name: 'Human Resources', code: 'hr', parentDepartmentId: 'parent' },
        })
    )
  ).toBe(true);
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('preserves the draft when creation fails', async () => {
  open();
  await screen.findByText('Operations');
  fireEvent.click(screen.getByRole('button', { name: 'Create department' }));
  fireEvent.change(screen.getByLabelText('Department name'), { target: { value: 'Engineering' } });
  fireEvent.change(screen.getByLabelText('Department code'), { target: { value: 'ENG' } });
  await screen.findByRole('option', { name: 'Operations (OPS)' });
  fixture.request.mockRejectedValueOnce(new Error('Request failed'));
  fireEvent.click(screen.getByRole('button', { name: 'Save department' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Save department' }).hasAttribute('disabled')).toBe(
      false
    )
  );
  expect(screen.getByLabelText<HTMLInputElement>('Department name').value).toBe('Engineering');
  expect(screen.getByRole('dialog')).toBeTruthy();
});

it('pages through departments and resets the page when searching', async () => {
  fixture.request.mockResolvedValue({
    companyDepartments: {
      nodes: [department],
      pageInfo: { ...pageInfo, totalCount: 26, totalPages: 2, hasNextPage: true },
    },
  });
  open();
  await screen.findByText('Operations');
  fireEvent.click(
    within(screen.getByRole('navigation', { name: 'Department pages' })).getByRole('button', {
      name: 'Next',
    })
  );
  await waitFor(() =>
    expect(fixture.request).toHaveBeenLastCalledWith(CompanyDepartmentsDocument, {
      page: { page: 2, perPage: 25 },
      search: null,
    })
  );
  fireEvent.change(screen.getByLabelText('Search departments'), { target: { value: ' ENG ' } });
  await waitFor(() =>
    expect(fixture.request).toHaveBeenLastCalledWith(CompanyDepartmentsDocument, {
      page: { page: 1, perPage: 25 },
      search: 'ENG',
    })
  );
});

it('retains a selected parent when its search results change', async () => {
  open();
  await screen.findByText('Operations');
  fireEvent.click(screen.getByRole('button', { name: 'Create department' }));
  await screen.findByRole('option', { name: 'Operations (OPS)' });
  fireEvent.change(screen.getByLabelText('Parent department'), { target: { value: 'parent' } });
  fixture.request.mockResolvedValue({
    companyDepartments: { nodes: [], pageInfo: { ...pageInfo, totalCount: 0 } },
  });
  fireEvent.change(screen.getByLabelText('Find parent department'), {
    target: { value: 'Finance' },
  });
  await waitFor(() =>
    expect(screen.getByLabelText<HTMLSelectElement>('Parent department').disabled).toBe(false)
  );
  expect(screen.getByLabelText<HTMLSelectElement>('Parent department').value).toBe('parent');
  expect(screen.getByRole('option', { name: 'Operations (OPS)' })).toBeTruthy();
});

it('ignores a successful create that returns after the company changes', async () => {
  let resolveCreate: (value: unknown) => void = () => undefined;
  const view = open();
  await screen.findByText('Operations');
  fireEvent.click(screen.getByRole('button', { name: 'Create department' }));
  fireEvent.change(screen.getByLabelText('Department name'), { target: { value: 'Engineering' } });
  fireEvent.change(screen.getByLabelText('Department code'), { target: { value: 'ENG' } });
  await screen.findByRole('option', { name: 'Operations (OPS)' });
  fixture.request.mockImplementation((document) =>
    document === CreateDepartmentDocument
      ? new Promise((resolve) => {
          resolveCreate = resolve;
        })
      : Promise.resolve({
          companyDepartments: { nodes: [], pageInfo: { ...pageInfo, totalCount: 0 } },
        })
  );
  fireEvent.click(screen.getByRole('button', { name: 'Save department' }));
  fixture.auth = { ...fixture.auth, tenantId: 'company-b' };
  view.rerender(
    <MemoryRouter initialEntries={['/admin/settings?tab=departments']}>
      <AdminSettingsPage />
    </MemoryRouter>
  );
  resolveCreate({ createDepartment: { ...department, id: 'old-company-create' } });
  await screen.findByText('No departments found. Create a department or try another search.');
  expect(screen.queryByText('Department created.')).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
});
