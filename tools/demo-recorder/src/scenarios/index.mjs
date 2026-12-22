import { recordLogin } from './login.mjs';
import { recordAttendance, recordPunch } from './attendance.mjs';
import { recordLeaveApply, recordLeaveApprove } from './leave.mjs';
import { recordPayroll } from './payroll.mjs';
import { recordExpense, recordTravel, recordExpenseTravelApprove } from './expenses.mjs';
import { recordProjectCatalogue, recordProjectTask, recordProjectAllocation } from './projects.mjs';
import { recordTimesheetEntry, recordTimesheetSubmit, recordTimesheetApprove, recordTimesheetRejectionSubmit, recordTimesheetReject } from './timesheets.mjs';
import { assetStories } from './asset-stories.mjs';

const project = { resource: 'project', key: 'code' };
const task = { resource: 'projectTask', key: 'code' };
const allocation = { resource: 'projectAllocation', key: 'id' };
const projectTaskIds = {
  'project-catalogue': ['admin-timesheet-settings-timesheet-settings-projects'],
  'project-task': ['admin-timesheet-settings-timesheet-settings-task-types'],
  'project-allocation': ['project-assignments', 'hr-timesheet-assignments-hr-timesheet-project-assignment-editor'],
  'timesheet-entry': ['timesheet-timesheet-entry-dialog', 'timesheet-timesheet-entries'],
  'timesheet-submit': ['timesheet-timesheet-submit-week'],
  'timesheet-approve': ['hr-timesheets-hr-timesheets-approval'],
  'timesheet-rejection-submit': ['timesheet-timesheet-submit-week'],
  'timesheet-reject': ['hr-timesheets-hr-timesheets-rejection'],
};
const definition = (id, file, title, role, route, operations, requires, run) => ({
  id, file, title, role, route, operations, requires, run,
  taskId: projectTaskIds[id][0], taskIds: projectTaskIds[id], feature: 'ATTENDANCE', recordingStatus: 'unrecorded', enabledByDefault: false,
  description: title, sourceBound: true,
});

export const stories = [
  { id: 'login', file: '01-sign-in', title: 'How to sign in', role: 'anonymous', run: recordLogin },
  { id: 'punch', file: '02-punch-in-out', title: 'Punch in and punch out', role: 'employee', run: recordPunch },
  { id: 'attendance', file: '03-my-attendance', title: 'View your attendance', role: 'employee', run: recordAttendance },
  { id: 'leave-apply', file: '04-apply-for-leave', title: 'Apply for leave', role: 'employee', run: recordLeaveApply },
  { id: 'leave-approve', file: '05-approve-leave', title: 'Approve a leave request', role: 'approver', requires: ['leave'], run: recordLeaveApprove },
  { id: 'payroll', file: '06-payslip-ctc-tax', title: 'Your payslip, CTC and income tax', role: 'employee', run: recordPayroll },
  { id: 'expense-submit', file: '07-submit-expense', title: 'Submit an expense claim', role: 'employee', run: recordExpense },
  { id: 'travel-submit', file: '08-request-travel', title: 'Request travel', role: 'employee', run: recordTravel },
  { id: 'expense-travel-approve', file: '09-approve-expense-travel', title: 'Approve expenses and travel', role: 'approver', requires: ['expense', 'travel'], run: recordExpenseTravelApprove },
  definition('project-catalogue', '10-project-catalogue', 'Create and rename a project', 'hr', '/admin/timesheet-settings', ['createTimesheetProject', 'renameTimesheetProject'], [], recordProjectCatalogue),
  definition('project-task', '11-project-task', 'Create and rename a project task', 'hr', '/admin/timesheet-settings', ['saveTimesheetTask'], [project], recordProjectTask),
  definition('project-allocation', '12-project-allocation', 'Allocate a project to an employee', 'hr', '/hr/timesheet-assignments', ['setEmployeeTimesheetProjects'], [project, task], recordProjectAllocation),
  definition('timesheet-entry', '13-timesheet-entry', 'Create and edit a timesheet entry', 'employee', '/timesheet', ['createTimesheetEntry', 'updateTimesheetEntry'], [project, task, allocation], recordTimesheetEntry),
  definition('timesheet-submit', '14-timesheet-submit', 'Submit the exact timesheet week', 'employee', '/timesheet', ['submitTimesheetWeek'], [{ resource: 'timesheetEntry', key: 'id' }], recordTimesheetSubmit),
  definition('timesheet-approve', '15-timesheet-approve', 'Independently approve a timesheet week', 'approver', '/hr/timesheets', ['approveTimesheetWeekBatch'], [{ resource: 'timesheetBatch', key: 'id' }], recordTimesheetApprove),
  definition('timesheet-rejection-submit', '16-timesheet-rejection-submit', 'Submit a separate week for review', 'employee', '/timesheet', ['createTimesheetEntry', 'submitTimesheetWeek'], [project, task, allocation, { resource: 'timesheetBatch', key: 'id' }], recordTimesheetRejectionSubmit),
  definition('timesheet-reject', '17-timesheet-reject', 'Reject the separate timesheet week', 'approver', '/hr/timesheets', ['rejectTimesheetWeekBatch'], [{ resource: 'timesheetBatch', key: 'id' }, { resource: 'timesheetRejectionBatch', key: 'id' }], recordTimesheetReject),
  ...assetStories,
];
