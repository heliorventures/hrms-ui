import { type FormEvent, useCallback, useEffect, useState } from 'react';

import {
  AttendanceAdjustmentPolicyDocument,
  TimesheetLockPolicyDocument,
  type ProjectAssignmentMode,
  UpsertAttendanceAdjustmentPolicyHrDocument,
  UpsertTimesheetLockPolicyHrDocument,
} from '../../api/graphql/graphql';
import { createPermissionService } from '../../auth/permissionService';
import PageHeader from '../../components/common/PageHeader';
import PageTabs, { PageTabPanel } from '../../components/common/PageTabs';
import { useAuth } from '../../contexts/AuthContext';
import { useFeedbackState } from '../../hooks/useFeedbackState';
import { useGraphClient } from '../../hooks/useGraphClient';
import { usePageTabs } from '../../hooks/usePageTabs';
import { graphQlUserMessage } from '../../utils/graphqlUserMessage';

import {
  AttendanceAdjustmentForm,
  TimesheetLockForm,
  PolicyFeedback,
} from './components/TimesheetPolicyForms';
import TimesheetCatalogue from './timesheetCatalog/TimesheetCatalogue';

const AdminHrTimesheetSettingsPage = () => {
  const { clientSession } = useAuth();
  const client = useGraphClient('client');
  const permissions = createPermissionService(clientSession);
  const canManageCatalog = permissions.canCapability('action.timesheet.manage');
  const canPolicyWide = permissions.canCapability('route.admin.timesheetSettings');

  const [maxSelfDays, setMaxSelfDays] = useState('14');
  const [editableWeekSpan, setEditableWeekSpan] = useState('4');
  const [lockApproved, setLockApproved] = useState(true);
  const [assignmentMode, setAssignmentMode] =
    useState<ProjectAssignmentMode>('OPEN_ACTIVE_PROJECTS');

  const [message, setMessage] = useFeedbackState<string | null>(null, 'success');
  const [error, setError] = useFeedbackState<string | null>(null, 'error');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const reloadPolicies = useCallback(async () => {
    setLoaded(false);
    try {
      const [adj, lock] = await Promise.all([
        client.request(AttendanceAdjustmentPolicyDocument),
        client.request(TimesheetLockPolicyDocument),
      ]);
      const d = adj.attendanceAdjustmentPolicy.maxSelfAdjustDays;
      setMaxSelfDays(String(d));
      const span = lock.timesheetLockPolicy.editableWeekSpan;
      setEditableWeekSpan(String(span));
      setLockApproved(Boolean(lock.timesheetLockPolicy.lockApprovedEntries));
      setAssignmentMode(lock.timesheetLockPolicy.projectAssignmentMode);
      setLoaded(true);
    } catch (err) {
      setError(graphQlUserMessage(err));
    }
  }, [client, setError]);

  useEffect(() => {
    void reloadPolicies();
  }, [reloadPolicies]);

  const saveAdjustment = async (e: FormEvent) => {
    e.preventDefault();
    if (!canPolicyWide || !loaded) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await client.request(UpsertAttendanceAdjustmentPolicyHrDocument, {
        input: { maxSelfAdjustDays: parseInt(maxSelfDays, 10) || 0 },
      });
      setMessage('Attendance adjustment policy saved.');
    } catch (err) {
      setError(graphQlUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const saveLock = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManageCatalog || !loaded) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await client.request(UpsertTimesheetLockPolicyHrDocument, {
        input: {
          editableWeekSpan: parseInt(editableWeekSpan, 10) || 1,
          lockApprovedEntries: lockApproved,
          projectAssignmentMode: assignmentMode,
        },
      });
      setMessage('Timesheet lock policy saved.');
    } catch (err) {
      setError(graphQlUserMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const tabs = [
    { id: 'adjustments', label: 'Missed Punch Rules' },
    { id: 'locking', label: 'Timesheet Lock Rules' },
    { id: 'projects', label: 'Projects' },
    { id: 'tasks', label: 'Project Task Types' },
  ];
  const { tab, setTab } = usePageTabs(tabs);

  return (
    <div className="space-y-4">
      <div data-tour-anchor="timesheet-settings.tabs">
        <PageTabs tabs={tabs} value={tab} onValueChange={setTab} />
      </div>
      <PageHeader title="Timesheet & attendance rules" />

      {(message || error) && <PolicyFeedback message={message} error={error} />}
      <PageTabPanel id="adjustments" activeTab={tab}>
        <AttendanceAdjustmentForm
          maxSelfDays={maxSelfDays}
          setMaxSelfDays={setMaxSelfDays}
          canPolicyWide={canPolicyWide && loaded}
          busy={busy}
          saveAdjustment={saveAdjustment}
        />
      </PageTabPanel>

      <PageTabPanel id="locking" activeTab={tab}>
        <TimesheetLockForm
          editableWeekSpan={editableWeekSpan}
          setEditableWeekSpan={setEditableWeekSpan}
          lockApproved={lockApproved}
          setLockApproved={setLockApproved}
          assignmentMode={assignmentMode}
          setAssignmentMode={setAssignmentMode}
          canManageCatalog={canManageCatalog && loaded}
          busy={busy}
          saveLock={saveLock}
        />
      </PageTabPanel>

      <PageTabPanel id="projects" activeTab={tab}>
        <TimesheetCatalogue kind="projects" canManage={canManageCatalog} />
      </PageTabPanel>
      <PageTabPanel id="tasks" activeTab={tab}>
        <TimesheetCatalogue kind="tasks" canManage={canManageCatalog} />
      </PageTabPanel>
    </div>
  );
};

export default AdminHrTimesheetSettingsPage;
