import { FormEvent, useEffect, useMemo, useState } from 'react';

import {
  CreateTimesheetEntryDocument,
  TimesheetProjectsForEmployeeDocument,
  UpdateTimesheetEntryDocument,
} from '../../../api/graphql/graphql';
import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import FeedbackToast from '../../../components/common/FeedbackToast';
import Input from '../../../components/common/Input';
import Select from '../../../components/common/Select';
import { useActionFeedback } from '../../../hooks/useActionFeedback';
import { useFeedbackState } from '../../../hooks/useFeedbackState';
import { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import {
  encodeTimesheetDescription,
  decodeTimesheetDescription,
} from '../../../utils/timesheetDescription';
import { clampIsoDateToRange } from '../../../utils/timesheetWeek';
import {
  formatTimesheetHours,
  parseTimesheetHours,
  validateTimesheetDayHours,
  validateTimesheetEntryHours,
  validateTimesheetWeekHours,
  weekMondayOfWorkDateIso,
} from '../../timesheet/timesheetRules';

import { useTimesheetTaskCatalogue } from './useTimesheetTaskCatalogue';

const TimesheetEntryFormActions = ({
  editing,
  submitting,
  loadingTasks,
  onClose,
}: {
  editing: boolean;
  submitting: boolean;
  loadingTasks: boolean;
  onClose: () => void;
}) => (
  <div className="flex gap-3">
    <Button type="submit" variant="primary" disabled={submitting || loadingTasks}>
      {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Submit Entry'}
    </Button>
    <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
      Cancel
    </Button>
  </div>
);

function validateTimesheetTaskSelection(project: string, task: string, loading: boolean) {
  if (!project.trim()) return 'Project is required.';
  if (loading) return 'Wait for the project task types to finish loading.';
  if (!task.trim()) return 'Task Type is required.';
  return null;
}

export interface TimesheetEntryFormProps {
  onClose: () => void;
  onSaved: () => void;
  /** Inclusive bounds for work date (YYYY-MM-DD). */
  allowedMinIso: string;
  allowedMaxIso: string;
  /** Initial date inside range when adding a row. */
  initialWorkDateIso?: string;
  /** Edit existing row (omit for create). */
  editing?: {
    id: string;
    workDate: string;
    hoursWorked: string;
    projectCode?: string | null;
    description?: string | null;
  };
  existingEntries?: Array<{
    id: string;
    workDate: string;
    hoursWorked: string;
  }>;
}

function localTodayIso(): string {
  const n = new Date();
  const y = n.getFullYear();
  const m = String(n.getMonth() + 1).padStart(2, '0');
  const d = String(n.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const TimesheetEntryForm = ({
  onClose,
  onSaved,
  allowedMinIso,
  allowedMaxIso,
  initialWorkDateIso,
  editing,
  existingEntries = [],
}: TimesheetEntryFormProps) => {
  const notifyAction = useActionFeedback();

  const client = useGraphClient('client');
  const defaultWorkDate = clampIsoDateToRange(
    initialWorkDateIso ?? localTodayIso(),
    allowedMinIso,
    allowedMaxIso
  );
  const [workDate, setWorkDate] = useState(editing?.workDate ?? defaultWorkDate);
  const [hoursWorked, setHoursWorked] = useState(
    editing ? formatTimesheetHours(editing.hoursWorked) : '8'
  );
  const [projectCode, setProjectCode] = useState(editing?.projectCode?.trim() ?? '');
  const decoded = decodeTimesheetDescription(editing?.description ?? null);
  const [taskCode, setTaskCode] = useState(decoded.task);
  const [notes, setNotes] = useState(decoded.notes);
  const [projects, setProjects] = useState<{ code: string; name: string }[]>([]);
  const { tasks, loading: loadingTasks } = useTimesheetTaskCatalogue(projectCode);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useFeedbackState<string | null>(null, 'error');

  useEffect(() => {
    setWorkDate((prev) => clampIsoDateToRange(prev, allowedMinIso, allowedMaxIso));
  }, [allowedMinIso, allowedMaxIso]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoadingCatalog(true);
        const rows: { code: string; name: string }[] = [];
        for (let offset = 0; ; offset += 100) {
          const r = await client.request(TimesheetProjectsForEmployeeDocument, {
            limit: 100,
            offset,
          });
          rows.push(...r.timesheetProjectsForEmployee);
          if (r.timesheetProjectsForEmployee.length < 100) break;
        }
        if (!cancelled) setProjects(rows);
      } catch {
        if (!cancelled) setProjects([]);
      } finally {
        if (!cancelled) setLoadingCatalog(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [client]);

  const projectOptions = useMemo(() => {
    const opts = projects.map((p) => ({ value: p.code, label: `${p.code} — ${p.name}` }));
    return [
      { value: '', label: loadingCatalog ? 'Loading Projects...' : 'Select Project' },
      ...opts,
    ];
  }, [projects, loadingCatalog]);

  const taskOptions = useMemo(() => {
    const opts = tasks.map((t) => ({ value: t.code, label: t.name }));
    if (taskCode && !tasks.some((t) => t.code === taskCode))
      opts.push({ value: taskCode, label: taskCode });
    let placeholder = 'No Tasks (Configure In Admin)';
    if (tasks.length) placeholder = 'Select Task Type';
    if (loadingTasks) placeholder = 'Loading Tasks...';
    return [{ value: '', label: placeholder }, ...opts];
  }, [tasks, taskCode, loadingTasks]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const wd = clampIsoDateToRange(workDate, allowedMinIso, allowedMaxIso);
    const hoursError = validateTimesheetEntryHours(hoursWorked);
    if (hoursError) {
      setFormError(hoursError);
      return;
    }
    const selectionError = validateTimesheetTaskSelection(projectCode, taskCode, loadingTasks);
    if (selectionError) {
      setFormError(selectionError);
      return;
    }
    const enteredHours = parseTimesheetHours(hoursWorked);
    const existingDayHours = existingEntries
      .filter((entry) => entry.workDate === wd && entry.id !== editing?.id)
      .reduce((total, entry) => total + (parseTimesheetHours(entry.hoursWorked) || 0), 0);
    const dayHoursError = validateTimesheetDayHours(existingDayHours + enteredHours);
    if (dayHoursError) {
      setFormError(dayHoursError);
      return;
    }
    const weekStart = weekMondayOfWorkDateIso(wd);
    const existingWeekHours = existingEntries
      .filter(
        (entry) => weekMondayOfWorkDateIso(entry.workDate) === weekStart && entry.id !== editing?.id
      )
      .reduce((total, entry) => total + (parseTimesheetHours(entry.hoursWorked) || 0), 0);
    const weekHoursError = validateTimesheetWeekHours(existingWeekHours + enteredHours);
    if (weekHoursError) {
      setFormError(weekHoursError);
      return;
    }
    setSubmitting(true);
    const desc = encodeTimesheetDescription(taskCode, notes);
    try {
      if (editing) {
        await client.request(UpdateTimesheetEntryDocument, {
          input: {
            id: editing.id,
            workDate: wd,
            hoursWorked,
            projectCode: projectCode.trim() || null,
            description: desc,
          },
        });
      } else {
        await client.request(CreateTimesheetEntryDocument, {
          input: {
            workDate: wd,
            hoursWorked,
            projectCode: projectCode.trim() || null,
            description: desc,
          },
        });
      }
      notifyAction('saved');
      onSaved();
      onClose();
    } catch (err) {
      setFormError(graphQlUserMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card title={editing ? 'Edit Timesheet Entry' : 'Add Timesheet Entry'}>
      <form onSubmit={(ev) => void handleSubmit(ev)} className="space-y-4">
        {formError && (
          <FeedbackToast variant={'error'} messageKey={formError}>
            {formError}
          </FeedbackToast>
        )}

        <Input
          type="date"
          label="Work Date"
          value={workDate}
          min={allowedMinIso}
          max={allowedMaxIso}
          onChange={(e) => setWorkDate(e.target.value)}
          fullWidth
          required
        />

        <Input
          label="Hours"
          value={hoursWorked}
          onChange={(e) => setHoursWorked(e.target.value)}
          fullWidth
          required
          inputMode="decimal"
        />

        <Select
          label="Project"
          value={projectCode}
          onChange={(e) => {
            setProjectCode(e.target.value);
            setTaskCode('');
          }}
          options={projectOptions}
          fullWidth
          required
        />

        <Select
          label="Task Type"
          value={taskCode}
          onChange={(e) => setTaskCode(e.target.value)}
          options={taskOptions}
          fullWidth
          disabled={!projectCode.trim() || loadingTasks}
          required
        />

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Notes
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            placeholder="Optional detail"
          />
        </div>

        <TimesheetEntryFormActions
          editing={Boolean(editing)}
          submitting={submitting}
          loadingTasks={loadingTasks}
          onClose={onClose}
        />
      </form>
    </Card>
  );
};

export default TimesheetEntryForm;
