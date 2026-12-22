// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import ProbationPolicyPanel from './ProbationPolicyPanel';

const { client } = vi.hoisted(() => ({ client: { request: vi.fn() } }));
const { request } = client;
vi.mock('../../../hooks/useGraphClient', () => ({ useGraphClient: () => client }));
afterEach(() => {
  cleanup();
  request.mockReset();
});

it('records six calendar months against the reviewed version and a named matching workflow', async () => {
  const policy = {
    version: 4,
    durationMonths: 3,
    topology: 'HOD_HR',
    workflowId: 'hod-hr',
    effectiveFrom: '2026-01-01',
    applicabilityMode: 'ALL_NEW_HIRES',
    employmentTypes: [],
  };
  request
    .mockResolvedValueOnce({
      latestProbationPolicy: policy,
      probationWorkflowOptions: [
        { id: 'hod-hr', name: 'Department assessment and HR', topology: 'HOD_HR' },
        { id: 'hr-only', name: 'HR confirmation', topology: 'HR_ONLY' },
      ],
    })
    .mockResolvedValueOnce({
      configureProbationPolicy: { ...policy, version: 5, durationMonths: 6 },
    });
  render(<ProbationPolicyPanel />);
  await screen.findByText('Department assessment and HR');
  expect(screen.queryByText('HR confirmation')).toBeNull();
  fireEvent.change(screen.getByLabelText('Probation duration'), { target: { value: '6' } });
  fireEvent.change(screen.getByLabelText('Policy effective date'), {
    target: { value: '2026-12-01' },
  });
  fireEvent.change(screen.getByLabelText('Policy review reason'), {
    target: { value: 'Reviewed six month policy' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Record probation policy' }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  expect(request.mock.calls[1]?.[1]).toEqual({
    input: {
      expectedVersion: 4,
      durationMonths: 6,
      topology: 'HOD_HR',
      workflowId: 'hod-hr',
      effectiveFrom: '2026-12-01',
      reason: 'Reviewed six month policy',
      applicabilityMode: 'ALL_NEW_HIRES',
      employmentTypes: [],
    },
  });
  await screen.findByText(/Latest policy version: 5/);
});

it('requires an explicit applicability choice for an unconfigured existing policy', async () => {
  request.mockResolvedValueOnce({
    latestProbationPolicy: {
      version: 1,
      durationMonths: 3,
      topology: 'HOD_HR',
      workflowId: 'hod-hr',
      effectiveFrom: '2026-01-01',
      applicabilityMode: 'UNCONFIGURED',
      employmentTypes: [],
    },
    probationWorkflowOptions: [{ id: 'hod-hr', name: 'HOD and HR', topology: 'HOD_HR' }],
  });
  render(<ProbationPolicyPanel />);
  await screen.findByText(/choose which new hires require probation/i);
  const choice = screen.getByLabelText('Probation applies to');
  expect(choice).toHaveProperty('value', '');
  fireEvent.change(screen.getByLabelText('Policy review reason'), {
    target: { value: 'Reviewed' },
  });
  expect(screen.getByRole('button', { name: 'Record probation policy' })).toHaveProperty(
    'disabled',
    true
  );
  expect(request).toHaveBeenCalledOnce();
});

it('can explicitly exclude new hires without requiring an unused confirmation workflow', async () => {
  request
    .mockResolvedValueOnce({ latestProbationPolicy: null, probationWorkflowOptions: [] })
    .mockResolvedValueOnce({
      configureProbationPolicy: {
        version: 1,
        durationMonths: 3,
        topology: 'HOD_HR',
        workflowId: null,
        effectiveFrom: '2026-12-19',
        applicabilityMode: 'NO_NEW_HIRES',
        employmentTypes: [],
      },
    });
  render(<ProbationPolicyPanel />);
  await screen.findByText(/choose which new hires require probation/i);
  fireEvent.change(screen.getByLabelText('Probation applies to'), {
    target: { value: 'NO_NEW_HIRES' },
  });
  expect(screen.queryByLabelText('Confirmation workflow')).toBeNull();
  fireEvent.change(screen.getByLabelText('Policy effective date'), {
    target: { value: '2026-12-19' },
  });
  fireEvent.change(screen.getByLabelText('Policy review reason'), {
    target: { value: 'No probation policy' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Record probation policy' }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  expect(request.mock.calls[1]?.[1]).toMatchObject({
    input: { applicabilityMode: 'NO_NEW_HIRES', employmentTypes: [], workflowId: null },
  });
});

it('requires selective employment types and preserves Unicode names for authoritative matching', async () => {
  request
    .mockResolvedValueOnce({
      latestProbationPolicy: null,
      probationWorkflowOptions: [{ id: 'hod-hr', name: 'HOD and HR', topology: 'HOD_HR' }],
    })
    .mockResolvedValueOnce({
      configureProbationPolicy: {
        version: 1,
        durationMonths: 3,
        topology: 'HOD_HR',
        workflowId: 'hod-hr',
        effectiveFrom: '2026-12-19',
        applicabilityMode: 'EMPLOYMENT_TYPES',
        employmentTypes: ['CAFÉ', 'CONTRACT'],
      },
    });
  render(<ProbationPolicyPanel />);
  await screen.findByText(/choose which new hires require probation/i);
  fireEvent.change(screen.getByLabelText('Probation applies to'), {
    target: { value: 'EMPLOYMENT_TYPES' },
  });
  fireEvent.change(screen.getByLabelText('Confirmation workflow'), { target: { value: 'hod-hr' } });
  fireEvent.change(screen.getByLabelText('Policy effective date'), {
    target: { value: '2026-12-19' },
  });
  fireEvent.change(screen.getByLabelText('Policy review reason'), {
    target: { value: 'Eligible contracts' },
  });
  const submit = screen.getByRole('button', { name: 'Record probation policy' });
  expect(submit).toHaveProperty('disabled', true);
  fireEvent.change(screen.getByLabelText('Applicable employment types'), {
    target: { value: 'A'.repeat(101) },
  });
  expect(submit).toHaveProperty('disabled', true);
  fireEvent.change(screen.getByLabelText('Applicable employment types'), {
    target: { value: ' café, CONTRACT, café ' },
  });
  fireEvent.click(submit);
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  expect(request.mock.calls[1]?.[1]).toMatchObject({
    input: { applicabilityMode: 'EMPLOYMENT_TYPES', employmentTypes: ['café', 'CONTRACT'] },
  });
});
