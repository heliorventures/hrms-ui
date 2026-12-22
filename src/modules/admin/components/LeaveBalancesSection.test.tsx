// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import type { ComponentProps } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

import LeaveBalancesSection from './LeaveBalancesSection';

vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ clientSession: null }) }));
type LeaveBalancesModel = ComponentProps<typeof LeaveBalancesSection>['model'];
const modelFor = (client: GraphQLClient): LeaveBalancesModel =>
  ({
    client,
    data: { leaveTypes: [], leavePolicies: [], holidayCalendars: [] },
    loading: false,
    error: null,
    provisionBusy: false,
    provisionYear: 2026,
    setProvisionYear: vi.fn(),
    runProvisionFromPolicies: vi.fn(),
    balanceForm: {
      employeeId: '',
      leaveTypeId: '',
      year: '2026',
      entitled: '0',
      used: '0',
      pending: '0',
      carried: '0',
    },
    adjustmentForm: { employeeId: '', leaveTypeId: '', year: '2026', delta: '1' },
    setBalanceForm: vi.fn(),
    setAdjustmentForm: vi.fn(),
    saveBalance: vi.fn(),
    adjustBalance: vi.fn(),
  }) as unknown as LeaveBalancesModel;
afterEach(cleanup);

it('lets both balance forms find an inactive employee using leave administration search', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  Object.defineProperty(client, 'request', {
    value: vi.fn().mockResolvedValue({
      leaveAdminEmployeeReferences: [
        {
          id: 'historical',
          employeeCode: 'E101',
          fullName: 'Historical Employee',
          isActive: false,
        },
      ],
    }),
  });
  const model = modelFor(client);
  render(<LeaveBalancesSection model={model} />);
  const searches = screen.getAllByLabelText('Search employees');
  fireEvent.change(searches[1], { target: { value: 'E101' } });
  fireEvent.change(searches[2], { target: { value: 'E101' } });
  await waitFor(() =>
    expect(screen.getAllByRole('option', { name: /Historical Employee/ })).toHaveLength(2)
  );
  const employees = screen.getAllByLabelText('Employee');
  fireEvent.change(employees[1], { target: { value: 'historical' } });
  fireEvent.change(employees[2], { target: { value: 'historical' } });
  expect(model.setBalanceForm).toHaveBeenCalledWith(
    expect.objectContaining({ employeeId: 'historical' })
  );
  expect(model.setAdjustmentForm).toHaveBeenCalledWith(
    expect.objectContaining({ employeeId: 'historical' })
  );
});

it('explains invariant balance recomputation without exposing a credit toggle', () => {
  render(
    <LeaveBalancesSection model={modelFor(new GraphQLClient('https://example.invalid/graphql'))} />
  );
  expect(screen.queryByRole('checkbox', { name: /available balance/i })).toBeNull();
  expect(
    screen.getByText(
      'Adjusts entitlement and consistently recomputes available balance from entitlement, carried forward, used, and pending days.'
    )
  ).toBeTruthy();
});
