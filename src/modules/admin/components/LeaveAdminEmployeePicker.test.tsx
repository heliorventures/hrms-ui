// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

import LeaveAdminEmployeePicker from './LeaveAdminEmployeePicker';

vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ clientSession: null }) }));
afterEach(cleanup);

it('pages employee matches and preserves the selected employee across searches', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const first = Array.from({ length: 50 }, (_, index) => ({
    id: `id-${index}`,
    employeeCode: `E${index}`,
    fullName: `Employee ${index}`,
    isActive: true,
  }));
  Object.defineProperty(client, 'request', {
    value: vi.fn((_document, variables: { offset: number }) =>
      Promise.resolve({
        leaveAdminEmployeeReferences:
          variables.offset === 0
            ? first
            : [{ id: 'id-50', employeeCode: 'E50', fullName: 'Employee 50', isActive: false }],
      })
    ),
  });
  const Form = () => {
    const [employeeId, setEmployeeId] = useState('');
    return (
      <LeaveAdminEmployeePicker
        client={client}
        value={employeeId}
        onChange={setEmployeeId}
        required
      />
    );
  };
  render(<Form />);
  fireEvent.change(screen.getByLabelText('Search employees'), { target: { value: 'Employee' } });
  await screen.findByRole('option', { name: /Employee 0/ });
  fireEvent.click(screen.getByRole('button', { name: 'Next employees' }));
  await screen.findByRole('option', { name: /Employee 50/ });
  fireEvent.change(screen.getByLabelText('Employee'), { target: { value: 'id-50' } });
  fireEvent.change(screen.getByLabelText('Search employees'), { target: { value: 'E1' } });
  await screen.findByRole('option', { name: 'Employee 1 (E1)' });
  expect(screen.getByLabelText<HTMLSelectElement>('Employee').value).toBe('id-50');
  expect(screen.getByRole('option', { name: /Employee 50/ })).toBeTruthy();
});

it('discards an older employee search after the search text changes', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  let finishOld!: (value: unknown) => void;
  const oldResult = new Promise((resolve) => {
    finishOld = resolve;
  });
  const request = vi.fn((_document, variables: { search: string }) =>
    variables.search === 'Old'
      ? oldResult
      : Promise.resolve({
          leaveAdminEmployeeReferences: [
            { id: 'new', employeeCode: 'NEW', fullName: 'New Employee', isActive: true },
          ],
        })
  );
  Object.defineProperty(client, 'request', { value: request });
  render(<LeaveAdminEmployeePicker client={client} value="" onChange={vi.fn()} />);
  fireEvent.change(screen.getByLabelText('Search employees'), { target: { value: 'Old' } });
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
  fireEvent.change(screen.getByLabelText('Search employees'), { target: { value: 'New' } });
  await screen.findByRole('option', { name: 'New Employee (NEW)' });
  await act(async () => {
    finishOld({
      leaveAdminEmployeeReferences: [
        { id: 'old', employeeCode: 'OLD', fullName: 'Old Employee', isActive: true },
      ],
    });
    await oldResult;
  });
  expect(screen.queryByRole('option', { name: 'Old Employee (OLD)' })).toBeNull();
  expect(screen.getByRole('option', { name: 'New Employee (NEW)' })).toBeTruthy();
});
