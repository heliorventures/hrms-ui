// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { TimesheetLockForm } from './TimesheetPolicyForms';

afterEach(cleanup);
it('offers strict assignments and explains that an empty list blocks new work', () => {
  const setMode = vi.fn();
  render(
    <TimesheetLockForm
      editableWeekSpan="2"
      setEditableWeekSpan={vi.fn()}
      lockApproved
      assignmentMode="OPEN_ACTIVE_PROJECTS"
      setAssignmentMode={setMode}
      setLockApproved={vi.fn()}
      canManageCatalog
      busy={false}
      saveLock={vi.fn()}
    />
  );
  fireEvent.change(screen.getByLabelText('Project assignment policy'), {
    target: { value: 'ASSIGNED_ONLY' },
  });
  expect(setMode).toHaveBeenCalledWith('ASSIGNED_ONLY');
  expect(screen.getByText(/requires at least one active assignment/)).toBeTruthy();
});
it('disables configuration without its management authority', () => {
  render(
    <TimesheetLockForm
      editableWeekSpan="2"
      setEditableWeekSpan={vi.fn()}
      lockApproved
      assignmentMode="ASSIGNED_ONLY"
      setAssignmentMode={vi.fn()}
      setLockApproved={vi.fn()}
      canManageCatalog={false}
      busy={false}
      saveLock={vi.fn()}
    />
  );
  expect(
    screen.getByRole<HTMLSelectElement>('combobox', { name: 'Project assignment policy' }).disabled
  ).toBe(true);
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Save Lock Policy' }).disabled).toBe(
    true
  );
});
