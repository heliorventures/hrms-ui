// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import TimesheetEntryForm from './TimesheetEntryForm';

const graphClient = vi.hoisted(() => ({ request: vi.fn() }));

vi.mock('../../../hooks/useGraphClient', () => ({
  useGraphClient: () => graphClient,
}));

beforeEach(() => {
  graphClient.request.mockResolvedValue({
    timesheetProjectsForEmployee: [],
    timesheetTaskCatalogue: [],
  });
});

afterEach(() => {
  cleanup();
  graphClient.request.mockReset();
});

describe('TimesheetEntryForm', () => {
  it('does not offer a previous project task while the selected project is loading', async () => {
    let resolveSecond: ((value: unknown) => void) | undefined;
    graphClient.request.mockImplementation(
      (_query: unknown, variables?: { projectCode?: string }) => {
        if (variables?.projectCode === 'FIRST')
          return Promise.resolve({
            timesheetTaskCatalogue: [{ code: 'old', name: 'First project task' }],
          });
        if (variables?.projectCode === 'SECOND')
          return new Promise((resolve) => {
            resolveSecond = resolve;
          });
        return Promise.resolve({
          timesheetProjectsForEmployee: [
            { code: 'FIRST', name: 'First' },
            { code: 'SECOND', name: 'Second' },
          ],
        });
      }
    );
    render(
      <TimesheetEntryForm
        allowedMinIso="2026-08-17"
        allowedMaxIso="2026-08-23"
        existingEntries={[]}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );
    await screen.findByRole('option', { name: /FIRST/ });
    fireEvent.change(screen.getByLabelText('Project'), { target: { value: 'FIRST' } });
    await screen.findByRole('option', { name: 'First project task' });
    fireEvent.change(screen.getByLabelText('Project'), { target: { value: 'SECOND' } });
    expect(screen.queryByRole('option', { name: 'First project task' })).toBeNull();
    expect(screen.getByLabelText<HTMLSelectElement>('Task Type').disabled).toBe(true);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Submit Entry' }).disabled).toBe(
      true
    );
    await waitFor(() => expect(resolveSecond).toBeTypeOf('function'));
    await act(async () => {
      resolveSecond?.({ timesheetTaskCatalogue: [{ code: 'new', name: 'Second project task' }] });
      await Promise.resolve();
    });
    await screen.findByRole('option', { name: 'Second project task' });
    expect(screen.getByLabelText<HTMLSelectElement>('Task Type').disabled).toBe(false);
  });

  it('shows stored decimal hours in the same user-facing format as timesheet rows', () => {
    render(
      <TimesheetEntryForm
        allowedMinIso="2026-08-17"
        allowedMaxIso="2026-08-23"
        editing={{
          id: 'entry-1',
          workDate: '2026-08-19',
          hoursWorked: '2.0000',
          projectCode: 'INTERNAL',
          description: null,
        }}
        existingEntries={[]}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect((screen.getByLabelText('Hours') as HTMLInputElement).value).toBe('2');
  });
});
