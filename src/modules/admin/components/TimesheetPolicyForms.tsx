import type { FormEvent } from 'react';

import type { ProjectAssignmentMode } from '../../../api/graphql/graphql';
import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import FeedbackToast from '../../../components/common/FeedbackToast';
import Input from '../../../components/common/Input';

type Shared = { busy: boolean };
export const PolicyFeedback = ({
  message,
  error,
}: {
  message: string | null;
  error: string | null;
}) => (
  <Card>
    {message && (
      <FeedbackToast variant="success" messageKey={message}>
        {message}
      </FeedbackToast>
    )}
    {error && (
      <FeedbackToast variant="error" messageKey={error}>
        {error}
      </FeedbackToast>
    )}
  </Card>
);
type AdjustmentProps = Shared & {
  maxSelfDays: string;
  setMaxSelfDays: (value: string) => void;
  canPolicyWide: boolean;
  saveAdjustment: (event: FormEvent) => Promise<void>;
};
export const AttendanceAdjustmentForm = ({
  maxSelfDays,
  setMaxSelfDays,
  canPolicyWide,
  busy,
  saveAdjustment,
}: AdjustmentProps) => (
  <Card title="Attendance Self-Adjust Window">
    <form
      className="space-y-3 max-w-md"
      data-tour-anchor="timesheet-settings.adjustment-policy"
      onSubmit={(ev) => void saveAdjustment(ev)}
    >
      <Input
        label="Max Calendar Days Employees May Self-Add Missed Punches"
        value={maxSelfDays}
        onChange={(e) => setMaxSelfDays(e.target.value)}
        inputMode="numeric"
        fullWidth
        disabled={!canPolicyWide}
      />
      <Button type="submit" variant="primary" disabled={!canPolicyWide || busy}>
        Save Adjustment Policy
      </Button>
      {!canPolicyWide && (
        <p className="text-xs text-gray-500">Needs HR attendance policy or timesheet manage.</p>
      )}
    </form>
  </Card>
);
type LockProps = Shared & {
  editableWeekSpan: string;
  setEditableWeekSpan: (value: string) => void;
  lockApproved: boolean;
  setLockApproved: (value: boolean) => void;
  assignmentMode: ProjectAssignmentMode;
  setAssignmentMode: (value: ProjectAssignmentMode) => void;
  canManageCatalog: boolean;
  saveLock: (event: FormEvent) => Promise<void>;
};
export const TimesheetLockForm = ({
  editableWeekSpan,
  setEditableWeekSpan,
  lockApproved,
  setLockApproved,
  assignmentMode,
  setAssignmentMode,
  canManageCatalog,
  busy,
  saveLock,
}: LockProps) => (
  <Card title="Timesheet Lock Policy">
    <form
      className="space-y-3 max-w-md"
      data-tour-anchor="timesheet-settings.lock-policy"
      onSubmit={(ev) => void saveLock(ev)}
    >
      <Input
        label="Editable Week Span (Rolling Mondays HR Allows Drafts For)"
        value={editableWeekSpan}
        onChange={(e) => setEditableWeekSpan(e.target.value)}
        inputMode="numeric"
        fullWidth
        disabled={!canManageCatalog}
      />
      <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
        <input
          type="checkbox"
          checked={lockApproved}
          disabled={!canManageCatalog}
          onChange={(e) => setLockApproved(e.target.checked)}
        />
        Lock approved timesheet rows from edits
      </label>
      <label className="block text-sm">
        Project assignment policy
        <select
          className="block w-full border border-line p-2"
          value={assignmentMode}
          disabled={!canManageCatalog}
          onChange={(event) => setAssignmentMode(event.target.value as ProjectAssignmentMode)}
        >
          <option value="OPEN_ACTIVE_PROJECTS">Open active projects when none assigned</option>
          <option value="ASSIGNED_ONLY">Assigned projects only</option>
        </select>
      </label>
      <p className="text-sm">
        Assigned projects only requires at least one active assignment. Open mode allows all active
        projects when the employee has no assignments; an existing assignment list still restricts
        choices. Historical entries keep their recorded project and task.
      </p>
      <Button type="submit" variant="primary" disabled={!canManageCatalog || busy}>
        Save Lock Policy
      </Button>
      {!canManageCatalog && <p className="text-xs text-gray-500">Needs timesheet:manage.</p>}
    </form>
  </Card>
);
