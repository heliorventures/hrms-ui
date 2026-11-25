// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ClientError } from 'graphql-request';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import {
  CompanyEmailSettingsDocument,
  CompanyEmailSettingsTestDocument,
  SaveCompanyEmailSettingsDocument,
  SendCompanyEmailSettingsTestDocument,
  type SaveEmailSettingsInput,
} from '../../../api/notification/graphql';
import type { ParsedClientSession } from '../../../auth/clientSession';
import AdminSettingsPage from '../AdminSettingsPage';

import { savedEmailSettings } from './emailSettings.testFixtures';
import EmailSettingsPanel from './EmailSettingsPanel';

const fixture = vi.hoisted(() => ({
  request: vi.fn<(document: unknown, variables?: Record<string, unknown>) => Promise<unknown>>(),
  auth: {} as {
    tenantId: string;
    user: { id: string };
    clientSession: ParsedClientSession;
  },
}));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => fixture.auth }));
vi.mock('../../../hooks/useGraphClient', () => ({ useGraphClient: () => fixture }));
const grant = (codes: string[]) => {
  fixture.auth = {
    tenantId: 'company-a',
    user: { id: 'actor' },
    clientSession: {
      permissions: new Set(codes),
      permissionScopes: Object.fromEntries(codes.map((code) => [code, 'ALL'])),
      resourceScopes: {},
      jwtRoles: ['CUSTOM_EMAIL'],
      persona: 'EMPLOYEE',
      mustChangePassword: false,
    },
  };
};
const open = () =>
  render(
    <MemoryRouter initialEntries={['/admin/settings?tab=email']}>
      <AdminSettingsPage />
    </MemoryRouter>
  );
beforeEach(() => {
  grant(['email_settings:read']);
  fixture.request.mockImplementation((document: unknown) => {
    if (document === CompanyEmailSettingsDocument)
      return Promise.resolve({ emailSettings: savedEmailSettings });
    if (document === SendCompanyEmailSettingsTestDocument)
      return Promise.resolve({
        sendEmailSettingsTest: { id: 'test', state: 'QUEUED', code: null },
      });
    if (document === CompanyEmailSettingsTestDocument)
      return Promise.resolve({ emailSettingsTest: { id: 'test', state: 'ACCEPTED', code: null } });
    if (document === SaveCompanyEmailSettingsDocument)
      return Promise.resolve({ saveEmailSettings: { ...savedEmailSettings, version: 4 } });
    return Promise.reject(new Error('Unexpected non-email request'));
  });
});
afterEach(() => {
  cleanup();
  fixture.request.mockReset();
});

it('email_only_user_enters_settings_without_employee_query', async () => {
  open();
  await screen.findByLabelText('SMTP server');
  expect(screen.getByRole('heading', { name: 'Company settings' })).toBeTruthy();
  expect(screen.getByRole('tab', { name: 'Email' })).toBeTruthy();
  expect(
    fixture.request.mock.calls.every(([document]) => document === CompanyEmailSettingsDocument)
  ).toBe(true);
  expect(screen.queryByText('Employee Directory Snapshot')).toBeNull();
});
it('read_only_cannot_edit_or_test', async () => {
  render(<EmailSettingsPanel />);
  const server = await screen.findByLabelText('SMTP server');
  expect((server as HTMLInputElement).disabled).toBe(true);
  expect(screen.queryByRole('button', { name: 'Save email settings' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Test saved settings' })).toBeNull();
  expect(screen.queryByLabelText('Sending-account password')).toBeNull();
});

it('email controls fill their responsive grid cells', async () => {
  render(<EmailSettingsPanel />);
  await screen.findByLabelText('SMTP server');
  for (const label of [
    'SMTP server',
    'Sending-account email',
    'Sender email',
    'Sender name',
    'Secure connection',
  ]) {
    expect(screen.getByLabelText(label).classList.contains('w-full')).toBe(true);
  }
});
it('manage_is_not_test and blank password preserves without reading it', async () => {
  grant(['email_settings:read', 'email_settings:manage']);
  render(<EmailSettingsPanel />);
  await screen.findByLabelText('SMTP server');
  expect(screen.queryByRole('button', { name: 'Test saved settings' })).toBeNull();
  fireEvent.change(screen.getByLabelText('Sender name'), { target: { value: 'Reviewed sender' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save email settings' }));
  await waitFor(() =>
    expect(
      fixture.request.mock.calls.some(([document]) => document === SaveCompanyEmailSettingsDocument)
    ).toBe(true)
  );
  const input = fixture.request.mock.calls.find(
    ([document]) => document === SaveCompanyEmailSettingsDocument
  )?.[1]?.input as SaveEmailSettingsInput | undefined;
  expect(input).toMatchObject({ expectedVersion: 3, credentialAction: 'PRESERVE' });
  expect(input?.credentialValue).toBeUndefined();
});
it('test_is_not_manage and only tests the saved sending account', async () => {
  grant(['email_settings:read', 'email_settings:test']);
  render(<EmailSettingsPanel />);
  await screen.findByLabelText('SMTP server');
  expect(screen.queryByRole('button', { name: 'Save email settings' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Test saved settings' }));
  await screen.findByText('Test queued for the saved sending-account mailbox.');
  const variables = fixture.request.mock.calls.find(
    ([document]) => document === SendCompanyEmailSettingsTestDocument
  )?.[1];
  expect(variables).toEqual({ expectedVersion: 3 });
  fireEvent.click(screen.getByRole('button', { name: 'Check test status' }));
  await screen.findByText(/Your email server accepted the test/);
});
it('stale_version_keeps_form_and_reports_conflict without raw error text', async () => {
  grant(['email_settings:read', 'email_settings:manage']);
  fixture.request.mockImplementation((document: unknown) =>
    document === CompanyEmailSettingsDocument
      ? Promise.resolve({ emailSettings: savedEmailSettings })
      : Promise.reject(
          new ClientError(
            {
              status: 200,
              errors: [
                {
                  message: 'PRIVATE PROVIDER DETAIL',
                  extensions: { code: 'EMAIL_SETTINGS_VERSION_CONFLICT' },
                },
              ],
            },
            { query: 'mutation Fixture { noop }' }
          )
        )
  );
  render(<EmailSettingsPanel />);
  await screen.findByLabelText('SMTP server');
  fireEvent.change(screen.getByLabelText('Sender name'), { target: { value: 'Keep this edit' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save email settings' }));
  await screen.findByText(/Email settings changed.*edits are kept/);
  expect(screen.getByLabelText<HTMLInputElement>('Sender name').value).toBe('Keep this edit');
  expect(screen.queryByText('PRIVATE PROVIDER DETAIL')).toBeNull();
});
it('clear is explicit and removes a replacement value before submission', async () => {
  grant(['email_settings:read', 'email_settings:manage']);
  render(<EmailSettingsPanel />);
  await screen.findByLabelText('SMTP server');
  fireEvent.change(screen.getByLabelText('Password action'), { target: { value: 'REPLACE' } });
  fireEvent.change(screen.getByLabelText('Sending-account password'), {
    target: { value: 'synthetic-only' },
  });
  fireEvent.change(screen.getByLabelText('Password action'), { target: { value: 'CLEAR' } });
  expect(screen.queryByLabelText('Sending-account password')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Save email settings' }));
  await waitFor(() =>
    expect(
      fixture.request.mock.calls.some(([document]) => document === SaveCompanyEmailSettingsDocument)
    ).toBe(true)
  );
  const input = fixture.request.mock.calls.find(
    ([document]) => document === SaveCompanyEmailSettingsDocument
  )?.[1]?.input as SaveEmailSettingsInput | undefined;
  expect(input).toMatchObject({ credentialAction: 'CLEAR', enabled: false });
  expect(input?.credentialValue).toBeUndefined();
});
it('permission revocation unmounts editing controls and does not submit stale work', async () => {
  grant(['email_settings:read', 'email_settings:manage']);
  const view = render(<EmailSettingsPanel />);
  await screen.findByLabelText('SMTP server');
  grant(['email_settings:read']);
  view.rerender(<EmailSettingsPanel />);
  await screen.findByLabelText('SMTP server');
  expect(screen.queryByRole('button', { name: 'Save email settings' })).toBeNull();
  expect(
    fixture.request.mock.calls.some(([document]) => document === SaveCompanyEmailSettingsDocument)
  ).toBe(false);
});

it('keyboard tabs keep email inside existing Settings and leave directory reads gated', async () => {
  grant(['role:manage', 'email_settings:read']);
  render(
    <MemoryRouter initialEntries={['/admin/settings?tab=administration']}>
      <AdminSettingsPage />
    </MemoryRouter>
  );
  const administration = await screen.findByRole('tab', { name: 'Administration' });
  await screen.findByRole('button', { name: 'Page information' }, { timeout: 10_000 });
  expect(fixture.request).not.toHaveBeenCalled();
  administration.focus();
  await userEvent.keyboard('{ArrowRight}');
  await screen.findByLabelText('SMTP server');
  expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Email' }));
  expect(screen.getByRole('tabpanel').id).toBe('page-feature-email');
  expect(screen.queryByText('Employee Directory Snapshot')).toBeNull();
});

it('Information opens with keyboard and restores trigger focus on Escape', async () => {
  render(<EmailSettingsPanel />);
  await screen.findByLabelText('SMTP server');
  const information = await screen.findByRole('button', { name: 'Page information' });
  information.focus();
  await userEvent.keyboard('{Enter}');
  await screen.findByRole('dialog', { name: 'Page information' });
  expect(screen.getByText(/For Google, use an App Password/)).toBeTruthy();
  await userEvent.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(document.activeElement).toBe(information);
});

it('revoked read access discards a secret draft and ignores a late query response', async () => {
  let resolve: ((data: { emailSettings: typeof savedEmailSettings }) => void) | undefined;
  fixture.request.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      })
  );
  grant(['email_settings:read', 'email_settings:manage']);
  const view = render(<EmailSettingsPanel />);
  await waitFor(() => expect(resolve).toBeDefined());
  grant([]);
  view.rerender(<EmailSettingsPanel />);
  resolve?.({ emailSettings: savedEmailSettings });
  await screen.findByText('Email settings access is required.');
  expect(screen.queryByLabelText('SMTP server')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Save email settings' })).toBeNull();
});
