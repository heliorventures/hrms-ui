import { DemoError, requireDemo } from '../contracts.mjs';
import { createFixedWorkflowReader, observeFixedWorkflowReader } from '../workflow-reads.mjs';
import { isId } from './project-contracts.mjs';

// Fixed selections from clientOperations.graphql and hrWorkspace.graphql. Never accept caller-supplied GraphQL.
export const workflowReads = Object.freeze({
  viewer: { field: 'viewerEmployeeId', query: 'query ViewerEmployeeId { viewerEmployeeId }' },
  projects: { field: 'timesheetProjectCatalogue', query: 'query TimesheetProjectCatalogue($offset: Int! = 0, $limit: Int! = 100) { timesheetProjectCatalogue(offset: $offset, limit: $limit) { code name } }' },
  tasks: { field: 'timesheetTaskCatalogue', query: 'query TimesheetTaskCatalogue($projectCode: String!, $offset: Int! = 0, $limit: Int! = 100) { timesheetTaskCatalogue(projectCode: $projectCode, offset: $offset, limit: $limit) { code name } }' },
  assignments: { field: 'employeeTimesheetProjectCodes', query: 'query EmployeeTimesheetProjectCodes($employeeId: ID!) { employeeTimesheetProjectCodes(employeeId: $employeeId) }' },
  entries: { field: 'timesheetEntries', query: 'query TimesheetBatchPreview($employeeId: ID!, $fromDate: NaiveDate, $toDate: NaiveDate, $limit: Int! = 100) { timesheetEntries(employeeId: $employeeId, fromDate: $fromDate, toDate: $toDate, limit: $limit) { id workDate hoursWorked projectCode description status batchId } }' },
  batches: { field: 'timesheetWeekBatches', query: 'query HrTimesheetWeekBatches($status: String, $limit: Int! = 80) { timesheetWeekBatches(status: $status, limit: $limit) { id employeeId employeeCode employeeName weekStartDate status submittedAt workflowInstanceId pendingApprovalStage pendingApprovalStepId viewerMayApprove } }' },
});

function validVariables(kind, variables) {
  const keys = Object.keys(variables).sort().join(',');
  if (kind === 'viewer') return keys === '';
  if (kind === 'assignments') return keys === 'employeeId' && isId(variables.employeeId);
  if (kind === 'batches') return keys === 'limit' && variables.limit === 80;
  if (kind === 'entries') return keys === 'employeeId,fromDate,limit,toDate' && isId(variables.employeeId) && /^\d{4}-\d{2}-\d{2}$/.test(variables.fromDate) && /^\d{4}-\d{2}-\d{2}$/.test(variables.toDate) && variables.limit === 100;
  return ['projects', 'tasks'].includes(kind) && keys === (kind === 'tasks' ? 'limit,offset,projectCode' : 'limit,offset') && variables.limit === 100 && Number.isInteger(variables.offset) && variables.offset >= 0 && variables.offset < 5000 && (kind !== 'tasks' || /^[A-Z0-9_-]{1,100}$/.test(variables.projectCode));
}

export const workflowReader = (ctx, uiRequest) => createFixedWorkflowReader(ctx, uiRequest, {
  reads: workflowReads, validVariables,
  verifyValue: (kind, value) => {
    if (kind !== 'viewer') requireDemo(Array.isArray(value) && value.length < (kind === 'batches' ? 80 : kind === 'entries' ? 100 : Infinity), 'READ_INCOMPLETE', 'The read may be truncated or incomplete. Narrow the demo data before recording.');
  },
});
export const observeWorkflowReader = (ctx, open) => observeFixedWorkflowReader(ctx, open, workflowReader);

export async function readCatalogue(read, kind, projectCode) {
  const result = [];
  for (let offset = 0; offset < 5000; offset += 100) {
    const page = await read(kind, { offset, limit: 100, ...(kind === 'tasks' ? { projectCode } : {}) });
    requireDemo(page.every(row => !result.some(old => old.code === row.code)) && new Set(page.map(row => row.code)).size === page.length, 'READ_AMBIGUOUS', 'Catalogue pagination returned duplicate identities.');
    result.push(...page);
    if (page.length < 100) return result;
  }
  throw new DemoError('READ_INCOMPLETE', 'The catalogue exceeded the bounded discovery limit.');
}
