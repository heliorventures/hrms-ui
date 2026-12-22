import { requireDemo } from '../contracts.mjs';

const check = (condition, message) => requireDemo(condition, 'WORKFLOW_MISMATCH', message);
export const isId = value => typeof value === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value) && !/^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(value);
const name = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 400;
const code = value => typeof value === 'string' && /^[A-Z0-9_-]{1,100}$/.test(value);
const realDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const hours = value => typeof value === 'string' && /^\d+(\.\d{1,2})?$/.test(value) && Number(value) > 0 && Number(value) <= 24;
export function weekOf(date) {
  check(realDate(date), 'A real work date is required.');
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7);
  return day.toISOString().slice(0, 10);
}
export function validateProjectStory(id, config) {
  if (!['project-catalogue', 'project-task', 'project-allocation', 'timesheet-entry', 'timesheet-submit', 'timesheet-approve', 'timesheet-rejection-submit', 'timesheet-reject'].includes(id)) return;
  const data = config.projects;
  check(data && ['projectName', 'projectRenamedName', 'taskName', 'taskRenamedName', 'employeeLabel', 'notes', 'rejectionReason'].every(key => name(data[key])), 'Configure explicit project, task, employee labels, notes and rejection reason.');
  check(isId(data.employeeId), 'Configure the exact demo employee UUID.');
  check(Array.isArray(data.expectedProjectCodes) && data.expectedProjectCodes.every(code) && new Set(data.expectedProjectCodes).size === data.expectedProjectCodes.length, 'Configure a unique expected existing project-code set.');
  check(data.expectedProjectCodes.length > 0 || data.allowEmptyAssignments === true, 'An empty assignment set requires explicit acknowledgement of the company assignment-mode semantics.');
  check(hours(data.hours) && hours(data.editedHours), 'Entry hours must be positive decimal hours up to 24.');
  check(data.projectName.trim() !== data.projectRenamedName.trim() && data.taskName.trim() !== data.taskRenamedName.trim() && Number(data.hours) !== Number(data.editedHours), 'Name edits and the hours edit must each change the saved value.');
  check(realDate(data.workDate) && realDate(data.rejectionWorkDate) && weekOf(data.workDate) !== weekOf(data.rejectionWorkDate), 'Configure two real work dates in distinct editable Monday weeks.');
}
export function resultOf(body, field) {
  check(body && (body.errors === undefined || (Array.isArray(body.errors) && body.errors.length === 0)) && body.data && typeof body.data === 'object' && !Array.isArray(body.data) && Object.hasOwn(body.data, field), 'The operation did not confirm its expected result. Reconcile it before retrying.');
  return body.data[field];
}
export function verifyCatalogue(body, field, expected) {
  const row = resultOf(body, field);
  check(code(row?.code) && row.name === expected.name && (!expected.code || row.code === expected.code), 'The catalogue result has a different code or name.');
  return { code: row.code, name: row.name };
}
export function verifyBoolean(body, field) {
  check(resultOf(body, field) === true, 'The Boolean operation did not confirm success.');
  return true;
}
export function verifyAssignment(actual, expected) {
  check(Array.isArray(actual) && actual.every(code) && new Set(actual).size === actual.length, 'The assignment response is missing or ambiguous.');
  const sorted = [...actual].sort();
  check(JSON.stringify(sorted) === JSON.stringify([...expected].sort()), 'The saved assignments differ from the exact preserved set.');
  return sorted;
}
export function verifyEntry(body, field, expected) {
  const row = resultOf(body, field);
  check(isId(row?.id) && (!expected.id || row.id === expected.id) && row.workDate === expected.workDate && row.projectCode === expected.projectCode && Number(row.hoursWorked) === Number(expected.hours), 'The entry response belongs to another entry, project, date or amount of work.');
  check(row.status === 'DRAFT' && !row.batchId, 'The entry is already submitted or locked.');
  if (expected.description !== undefined && field === 'updateTimesheetEntry') check(row.description === expected.description, 'The saved task/notes do not match this run.');
  return row;
}
export function verifyWeek(body, expected) {
  const row = resultOf(body, 'submitTimesheetWeek');
  check(isId(row?.id) && isId(row.workflowInstanceId) && row.employeeId === expected.employeeId && row.weekStartDate === expected.weekStartDate && row.status === 'PENDING', 'The submitted batch does not confirm this employee and exact pending week.');
  return row;
}
export function exactBatch(rows, expected) {
  check(Array.isArray(rows), 'The batch list is missing.');
  const matches = rows.filter(row => row.id === expected.batchId);
  check(matches.length === 1, 'The exact batch is absent or ambiguous.');
  const row = matches[0];
  check(row.employeeId === expected.employeeId && row.weekStartDate === expected.weekStartDate && (!expected.workflowInstanceId || row.workflowInstanceId === expected.workflowInstanceId), 'The batch identity changed.');
  return row;
}
export function verifyReviewTarget(rows, expected, viewerEmployeeId) {
  const row = exactBatch(rows, expected);
  check(isId(viewerEmployeeId) && viewerEmployeeId !== expected.employeeId && row.status === 'PENDING' && row.viewerMayApprove === true && isId(row.pendingApprovalStepId), 'An independent current eligible reviewer and exact pending step are required.');
  return row;
}
export function verifyApproval(body, expected) {
  const row = exactBatch([resultOf(body, 'approveTimesheetWeekBatch')], expected);
  check(['PENDING', 'APPROVED'].includes(row.status), 'The approval did not confirm an accepted workflow step.');
  check(row.status !== 'PENDING' || isId(row.workflowInstanceId), 'An intermediate approval must retain its workflow identity.');
  return { ...row, final: row.status === 'APPROVED' };
}
export function verifyWeekEntries(rows, expected) {
  check(Array.isArray(rows), 'Week entries are missing.');
  const week = rows.filter(row => realDate(row.workDate) && weekOf(row.workDate) === expected.weekStartDate);
  check(rows.length === week.length, 'The filtered week read returned an invalid or out-of-week entry.');
  check(week.length === 1, 'Submission requires only the single intended demo entry in that week.');
  const row = week[0];
  check(row.id === expected.entryId && row.workDate === expected.workDate && row.projectCode === expected.projectCode && row.status === 'DRAFT' && !row.batchId, 'The week contains an unrelated, changed, submitted or locked entry.');
  if (expected.description !== undefined) check(row.description === expected.description && Number(row.hoursWorked) === Number(expected.hours), 'The entry task, run marker or hours changed before submission.');
  return row;
}

export function verifySubmittedEntries(rows, expected, batchId) {
  check(Array.isArray(rows) && rows.length === 1 && rows[0].status === 'SUBMITTED' && rows[0].batchId === batchId, 'The complete submitted entry set must belong to the exact new batch.');
  verifyWeekEntries(rows.map(row => ({ ...row, status: 'DRAFT', batchId: null })), { ...expected, entryId: expected.id });
  return rows[0];
}
