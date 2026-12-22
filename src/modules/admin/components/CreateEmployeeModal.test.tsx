// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { graphqlDocumentSource } from '../../../testUtils/graphqlDocumentSource';

import CreateEmployeeModal from './CreateEmployeeModal';

const graphClient = vi.hoisted(() => ({ request: vi.fn() }));
const graphState = vi.hoisted(() => ({ client: graphClient }));

vi.mock('../../../hooks/useGraphClient', () => ({
  useGraphClient: () => graphState.client,
}));

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    can: (permission: string) => permission === 'role:manage',
    clientSession: {
      permissions: new Set(['role:manage']),
      permissionScopes: { 'role:manage': 'ALL' },
    },
  }),
}));

function directoryResponse() {
  return {
    departments: [],
    employeeDepartmentReferences: { nodes: [], hasMore: false, totalCount: 0 },
    designations: [],
    employees: [],
    tenantDirectoryRoles: [{ id: 'role-1', name: 'EMPLOYEE', isSystemRole: true }],
  };
}

const Harness = () => {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open employee modal
      </button>
      <CreateEmployeeModal isOpen={open} onClose={() => setOpen(false)} onCreated={vi.fn()} />
    </>
  );
};

beforeEach(() => {
  graphState.client = graphClient;
  graphClient.request.mockImplementation((document: unknown) => {
    const source = graphqlDocumentSource(document);
    if (source.includes('EmployeeModal') || source.includes('query EmployeeDepartmentReferences')) {
      return Promise.resolve(directoryResponse());
    }
    return Promise.reject(
      Object.assign(new Error('email is already in use in this tenant'), {
        code: 'USER_EMAIL_CONFLICT',
      })
    );
  });
});

afterEach(() => {
  cleanup();
  graphClient.request.mockReset();
});

describe('CreateEmployeeModal command ownership', () => {
  it('does not close the new company form after a former company create finishes', async () => {
    let finish: ((value: unknown) => void) | undefined;
    graphClient.request.mockImplementation((document: unknown) =>
      graphqlDocumentSource(document).includes('mutation CreateEmployee')
        ? new Promise((resolve) => {
            finish = resolve;
          })
        : Promise.resolve(directoryResponse())
    );
    const created = vi.fn();
    const closed = vi.fn();
    const view = render(<CreateEmployeeModal isOpen onCreated={created} onClose={closed} />);
    const code = await screen.findByLabelText(/employee code/i);
    fireEvent.click(screen.getByLabelText(/create login/i));
    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Former' } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Employee' } });
    const form = code.closest('form');
    if (!form) throw new Error('Employee form missing');
    fireEvent.submit(form);
    await waitFor(() => expect(finish).toBeTypeOf('function'));
    graphState.client = { request: vi.fn().mockResolvedValue(directoryResponse()) };
    view.rerender(<CreateEmployeeModal isOpen onCreated={created} onClose={closed} />);
    await act(async () => {
      await Promise.resolve();
      finish?.({ createEmployee: { id: 'former-company' } });
    });
    expect(created).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
    expect(screen.getByLabelText<HTMLInputElement>(/first name/i).value).toBe('');
  });
  it('allocates automatically and keeps the same request key after an API failure', async () => {
    render(<Harness />);
    const code = await screen.findByLabelText<HTMLInputElement>(/employee code/i);
    expect(code.readOnly).toBe(true);
    expect(code.required).toBe(false);
    fireEvent.click(screen.getByLabelText(/create login/i));
    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Next' } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Employee' } });
    const form = code.closest('form');
    if (!form) throw new Error('Employee form missing');
    fireEvent.submit(form);
    await waitFor(() =>
      expect(
        graphClient.request.mock.calls.filter(([doc]) =>
          graphqlDocumentSource(doc).includes('mutation CreateEmployee')
        )
      ).toHaveLength(1)
    );
    fireEvent.submit(form);
    await waitFor(() =>
      expect(
        graphClient.request.mock.calls.filter(([doc]) =>
          graphqlDocumentSource(doc).includes('mutation CreateEmployee')
        )
      ).toHaveLength(2)
    );
    const writes = graphClient.request.mock.calls.filter(([doc]) =>
      graphqlDocumentSource(doc).includes('mutation CreateEmployee')
    );
    const first = writes[0][1] as { input: { requestId: string; employeeCode?: string } };
    const second = writes[1][1] as { input: { requestId: string } };
    expect(first.input.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(first.input.employeeCode).toBeUndefined();
    expect(second.input.requestId).toBe(first.input.requestId);
  });
});

describe('CreateEmployeeModal field lifecycle', () => {
  it('prevents browser history suggestions in employee identity fields', async () => {
    render(<Harness />);

    const employeeCode = await screen.findByLabelText(/employee code/i);
    const dateOfJoining = screen.getByLabelText(/date of joining/i);
    const firstName = screen.getByLabelText(/first name/i);
    const lastName = screen.getByLabelText(/last name/i);
    const form = employeeCode.closest('form');

    expect(form?.getAttribute('autocomplete')).toBe('off');
    expect(employeeCode.getAttribute('name')).toBe('new-employee-code');
    expect(dateOfJoining.getAttribute('name')).toBe('new-employee-date-of-joining');
    expect(firstName.getAttribute('name')).toBe('new-employee-first-name');
    expect(lastName.getAttribute('name')).toBe('new-employee-last-name');
    for (const field of [employeeCode, dateOfJoining, firstName, lastName]) {
      expect(field.getAttribute('autocomplete')).toBe('off');
    }
  });

  it('opens with a clean form after a previous create error was closed', async () => {
    render(<Harness />);

    await screen.findByLabelText(/employee code/i);
    fireEvent.change(screen.getByLabelText(/employee code/i), { target: { value: 'EMP-2208' } });
    fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'Demo' } });
    fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'User' } });
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'demo.user' } });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'existing@example.test' },
    });
    fireEvent.change(screen.getByLabelText('Initial Password'), {
      target: { value: 'Password123!' },
    });
    fireEvent.change(screen.getByLabelText('Confirm Password'), {
      target: { value: 'Password123!' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Create' }));

    await screen.findByText(
      'A login account already uses this email address. Use a different email or leave it blank.'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open employee modal' }));

    await waitFor(() =>
      expect(
        screen.queryByText(
          'A login account already uses this email address. Use a different email or leave it blank.'
        )
      ).toBeNull()
    );
    expect(screen.getByLabelText<HTMLInputElement>(/employee code/i).value).toBe('');
    expect(screen.getByLabelText<HTMLInputElement>('Email').value).toBe('');
  });
});

it('submits the employment type needed to evaluate a selective probation policy', async () => {
  render(<Harness />);
  const employmentType = await screen.findByLabelText('Employment type');
  expect(screen.queryByLabelText('Status')).toBeNull();
  expect(screen.getByText(/status is set automatically from the company policy/i)).toBeTruthy();
  fireEvent.change(employmentType, { target: { value: ' Permanent ' } });
  fireEvent.click(screen.getByLabelText(/create login/i));
  fireEvent.change(screen.getByLabelText(/first name/i), { target: { value: 'New' } });
  fireEvent.change(screen.getByLabelText(/last name/i), { target: { value: 'Employee' } });
  const form = employmentType.closest('form');
  if (!form) throw new Error('Employee form missing');
  fireEvent.submit(form);
  await waitFor(() => {
    const call = graphClient.request.mock.calls.find(([document]) =>
      graphqlDocumentSource(document).includes('mutation CreateEmployee')
    );
    expect(call?.[1]).toMatchObject({ input: { employmentType: 'Permanent' } });
  });
});
