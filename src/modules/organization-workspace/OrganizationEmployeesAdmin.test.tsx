// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import type { CommandIntent } from './organizationCommand';
import OrganizationEmployeesAdmin from './OrganizationEmployeesAdmin';
import type { OrganizationScope } from './organizationTypes';

vi.mock('./OrganizationSourceEmployeePicker', () => ({ default: () => null }));
vi.mock('./useOrganizationQuery', () => ({
  useOrganizationQuery: (owner: string | null) => ({
    data: owner?.includes('employee-references')
      ? { record: { departments: [], designations: [], employment_types: [], statuses: [] } }
      : null,
    loading: false,
    error: null,
    refresh: vi.fn(),
  }),
}));
afterEach(cleanup);

it('creates a source employee with an automatic code and a required joining date', async () => {
  const submit = vi
    .fn<(...args: [string, string, CommandIntent]) => Promise<void>>()
    .mockResolvedValue(undefined);
  const scope = {
    ownerKey: 'owner',
    organization: { id: 'org-1', version: 1 },
    companies: [],
    company: { membershipId: 'member-1', name: 'Company', version: 1, capabilities: [] },
    commands: { submit, commands: [] },
  } as unknown as OrganizationScope;
  const user = userEvent.setup();
  render(<OrganizationEmployeesAdmin scope={scope} />);
  await user.click(screen.getByRole('button', { name: 'New source employee' }));
  expect(screen.queryByLabelText('Employee code')).toBeNull();
  expect(screen.getByText(/employee code will be allocated automatically/i)).toBeTruthy();
  const joiningDate = screen.getByLabelText('Joining date');
  expect(joiningDate.hasAttribute('required')).toBe(true);
  await user.type(screen.getByLabelText('First name'), 'Alex');
  await user.type(screen.getByLabelText('Last name'), 'Morgan');
  await user.type(screen.getByRole('textbox', { name: 'Employment type' }), 'PERMANENT');
  await user.click(screen.getByRole('button', { name: 'Create employee in source company' }));
  expect(submit).not.toHaveBeenCalled();
  await user.type(joiningDate, '2026-12-19');
  await user.click(screen.getByRole('button', { name: 'Create employee in source company' }));
  await waitFor(() => expect(submit).toHaveBeenCalledOnce());
  const call = submit.mock.lastCall;
  if (!call) throw new Error('Employee creation command was not submitted');
  const [organizationId, companyName, intent] = call;
  expect(organizationId).toBe('org-1');
  expect(companyName).toBe('Company');
  expect(intent.commandId).toBeTruthy();
  expect(intent.resourceId).toBeTruthy();
  expect(intent).toMatchObject({ membershipId: 'member-1', operation: 'employee_create' });
  expect(intent.payload).toEqual({
    date_of_joining: '2026-12-19',
    first_name: 'Alex',
    last_name: 'Morgan',
    employment_type: 'PERMANENT',
  });
});
