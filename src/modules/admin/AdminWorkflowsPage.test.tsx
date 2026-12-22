// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  AdminCreateWorkflowDocument,
  AdminCreateWorkflowStepDocument,
  AdminWorkflowsDataDocument,
  AdminWorkflowsStepsDataDocument,
} from '../../api/graphql/graphql';

import AdminWorkflowsPage from './AdminWorkflowsPage';

const state = vi.hoisted(() => ({
  tenant: { id: 'tenant-a' },
  session: {
    employeeId: 'viewer',
    permissions: new Set(['workflow:manage']),
    permissionScopes: { 'workflow:manage': 'ALL' },
    resourceScopes: {},
    jwtRoles: [],
    persona: 'HR',
    mustChangePassword: false,
  },
  client: { request: vi.fn() },
}));
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ clientSession: state.session }),
}));
vi.mock('../../contexts/TenantContext', () => ({
  useTenant: () => ({ currentTenant: state.tenant }),
}));
vi.mock('../../hooks/useGraphClient', () => ({ useGraphClient: () => state.client }));
vi.mock('./WorkflowDesignerSteps', () => ({
  default: ({
    workflowId,
    steps,
    onDeleteStep,
    onReorder,
  }: {
    workflowId: string;
    steps: { id: string }[];
    onDeleteStep: (id: string) => void;
    onReorder: (id: string, ids: string[]) => void;
  }) => (
    <div>
      <span>{steps.map((step) => step.id).join(',')}</span>
      <button onClick={() => onDeleteStep('leave-step')}>Foreign delete</button>
      <button onClick={() => onReorder('leave', ['leave-step'])}>Foreign reorder</button>
      <button onClick={() => onReorder(workflowId, ['leave-step'])}>Foreign step reorder</button>
    </div>
  ),
}));

const workflows = [
  { id: 'leave', name: 'Leave definition', entityType: 'LEAVE_REQUEST', isActive: true },
  { id: 'expense', name: 'Expense definition', entityType: 'EXPENSE', isActive: true },
  { id: 'travel', name: 'Travel definition', entityType: 'TRAVEL_REQUEST', isActive: true },
  { id: 'time', name: 'Timesheet definition', entityType: 'TIMESHEET_WEEK_BATCH', isActive: true },
];
beforeEach(() => {
  state.tenant = { id: 'tenant-a' };
  state.session.employeeId = 'viewer';
  state.client.request.mockReset().mockImplementation((document: unknown) => {
    if (document === AdminWorkflowsDataDocument)
      return Promise.resolve({
        workflows,
        workflowInstances: workflows.map((w) => ({
          id: `${w.id}-request`,
          workflowId: w.id,
          entityType: w.entityType,
          entityId: w.id,
          status: `${w.id}-pending`,
        })),
      });
    if (document === AdminWorkflowsStepsDataDocument)
      return Promise.resolve({
        workflowsWithSteps: workflows.map((workflow) => ({
          workflow,
          steps: [
            { id: `${workflow.id}-step`, sequenceOrder: 1, stepName: 'Approve', canSkip: false },
          ],
        })),
      });
    throw new Error('Unexpected mutation');
  });
});
afterEach(cleanup);
function setup(path: string) {
  const router = createMemoryRouter(
    [{ path: '/workplace/workflows', element: <AdminWorkflowsPage /> }],
    { initialEntries: [path] }
  );
  const view = render(<RouterProvider router={router} />);
  return { router, ...view };
}
describe('workflow domain workspace', () => {
  it('creates an empty probation definition for explicit HOD and HR stage configuration', async () => {
    const workflow = {
      id: 'probation',
      name: 'Probation Approval',
      entityType: 'PROBATION_CONFIRMATION',
      isActive: true,
    };
    state.client.request
      .mockReset()
      .mockResolvedValueOnce({ workflows: [], workflowInstances: [] })
      .mockResolvedValueOnce({ workflowsWithSteps: [] })
      .mockResolvedValueOnce({ createWorkflow: workflow })
      .mockResolvedValueOnce({ workflows: [workflow], workflowInstances: [] })
      .mockResolvedValueOnce({ workflowsWithSteps: [{ workflow, steps: [] }] });
    setup('/workplace/workflows?domain=probation');
    const button = screen.getByRole('button', { name: 'Create Approval Workflow' });
    await waitFor(() => expect(button).toHaveProperty('disabled', false));
    fireEvent.click(button);
    await waitFor(() => expect(state.client.request).toHaveBeenCalledTimes(5));
    expect(state.client.request.mock.calls[2]?.[0]).toBe(AdminCreateWorkflowDocument);
    expect(state.client.request.mock.calls[2]?.[1]).toEqual({
      input: {
        name: 'Probation Approval',
        entityType: 'PROBATION_CONFIRMATION',
        isActive: true,
        initialApproverType: null,
      },
    });
    await screen.findByLabelText('Probation stage');
  });
  it('adds a required HOD assessment followed by HR and prevents a duplicate stage', async () => {
    const workflow = {
      id: 'probation',
      name: 'Probation definition',
      entityType: 'PROBATION_CONFIRMATION',
      isActive: true,
    };
    type Stage = {
      id: string;
      sequenceOrder: number;
      stepName: string;
      approverType: string;
      approverPermission: string;
      canSkip: boolean;
    };
    const steps: Stage[] = [];
    state.client.request.mockImplementation((document: unknown, variables: unknown) => {
      if (document === AdminWorkflowsDataDocument)
        return Promise.resolve({ workflows: [workflow], workflowInstances: [] });
      if (document === AdminWorkflowsStepsDataDocument)
        return Promise.resolve({ workflowsWithSteps: [{ workflow, steps: [...steps] }] });
      if (document === AdminCreateWorkflowStepDocument) {
        const { input } = variables as { input: Omit<Stage, 'id'> };
        const step = { id: `step-${steps.length + 1}`, ...input };
        steps.push(step);
        return Promise.resolve({ createWorkflowStep: step });
      }
      throw new Error('Unexpected workflow command');
    });
    setup('/workplace/workflows?domain=probation');
    await screen.findByRole('option', { name: 'Probation definition (Probation)' });
    fireEvent.change(screen.getByLabelText('Workflow'), { target: { value: 'probation' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add Step' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Probation stage')).toHaveProperty(
        'value',
        'employee:probation_hr'
      )
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add Step' }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Add Step' })).toHaveProperty('disabled', true)
    );
    expect(
      steps.map((step) => [
        step.sequenceOrder,
        step.approverPermission,
        step.approverType,
        step.canSkip,
      ])
    ).toEqual([
      [1, 'employee:probation_hod', 'PERMISSION', false],
      [2, 'employee:probation_hr', 'PERMISSION', false],
    ]);
    expect(screen.getByText('Ready for HOD assessment followed by HR confirmation.')).toBeTruthy();
  });
});
describe('workflow domain navigation', () => {
  it('defaults the compatibility URL to Leave', async () => {
    setup('/workplace/workflows');
    await screen.findByText('leave-pending');
    expect(
      within(screen.getByLabelText('Approval for'))
        .getAllByRole('option')
        .map((o) => o.textContent)
    ).toEqual(['Leave']);
    expect(screen.queryByText('expense-pending')).toBeNull();
  });
  it('filters choices, definitions, steps and requests to expenses and travel', async () => {
    setup('/workplace/workflows?domain=expenses');
    await screen.findByText('expense-pending');
    expect(
      within(screen.getByLabelText('Approval for'))
        .getAllByRole('option')
        .map((o) => o.textContent)
    ).toEqual(['Expenses', 'Travel']);
    expect(screen.getByText('travel-pending')).toBeTruthy();
    expect(screen.queryByText('leave-pending')).toBeNull();
    expect(screen.queryByText('time-pending')).toBeNull();
    expect(screen.queryByText('leave-step')).toBeNull();
    expect(screen.queryByText('Leave definition')).toBeNull();
    for (const label of ['Foreign delete', 'Foreign reorder', 'Foreign step reorder'])
      fireEvent.click(screen.getAllByText(label)[0]);
    expect(state.client.request).toHaveBeenCalledTimes(2);
  });
  it('resets drafts and visible data when switching domains and going back', async () => {
    const { router } = setup('/workplace/workflows?domain=leave');
    await screen.findByText('leave-pending');
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Unsaved leave draft' } });
    await act(async () => {
      await router.navigate('/workplace/workflows?domain=timesheets');
    });
    await screen.findByText('time-pending');
    expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Timesheets Approval');
    expect(screen.queryByText('leave-pending')).toBeNull();
    await act(async () => {
      await router.navigate(-1);
    });
    await screen.findByText('leave-pending');
    expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Leave Approval');
    expect(screen.queryByText('time-pending')).toBeNull();
  });
  it.each(['bogus', '', 'leave&domain=expenses'])(
    'makes no request for invalid domain %s',
    (domain) => {
      setup(`/workplace/workflows?domain=${domain}`);
      expect(screen.getByRole('alert').textContent).toContain('Invalid approval rules view');
      expect(state.client.request).not.toHaveBeenCalled();
    }
  );
  it('resets editor state when the authorization identity changes', async () => {
    const { rerender } = setup('/workplace/workflows?domain=leave');
    await screen.findByText('leave-pending');
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Private draft' } });
    state.session.employeeId = 'other-viewer';
    // A context update rerenders the page even when the GraphQL client stays stable.
    const router = createMemoryRouter([{ path: '*', element: <AdminWorkflowsPage /> }], {
      initialEntries: ['/workplace/workflows?domain=leave'],
    });
    rerender(<RouterProvider router={router} />);
    await screen.findByText('leave-pending');
    expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Leave Approval');
  });
});
