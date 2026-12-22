import { requireDemo } from '../contracts.mjs';
import { enabled } from '../mutations.mjs';
import { anchor } from '../navigation.mjs';
import { captureWorkflowWrite } from '../workflow-capture.mjs';
import { exactBatch, isId, verifyApproval, verifyBoolean, verifyEntry, verifyReviewTarget, verifySubmittedEntries, verifyWeek, verifyWeekEntries, weekOf } from './project-contracts.mjs';
import { openWorkflow, retain, selectCode } from './project-ui.mjs';

const dateAfter = (date, days) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const expectedBatch = resource => ({ batchId: resource.id, employeeId: resource.employeeId, weekStartDate: resource.weekStartDate, workflowInstanceId: resource.workflowInstanceId });

async function employeeWorkspace(ctx, date) {
  const read = await openWorkflow(ctx, '/timesheet', 'timesheet.entries');
  requireDemo(await read('viewer') === ctx.config.projects.employeeId, 'EMPLOYEE_CONTEXT_MISMATCH', 'The current employee session does not match the configured demo subject.');
  await anchor(ctx.page, 'timesheet.period-view').selectOption('week');
  const week = weekOf(date);
  const submit = anchor(ctx.page, 'timesheet.submit-week');
  for (let n = 0; n < 104; n++) {
    const current = (await submit.textContent()).match(/Submit Week (\d{4}-\d{2}-\d{2}) For Approval/)?.[1];
    requireDemo(current, 'WEEK_NOT_VISIBLE', 'The weekly submit control does not identify its exact Monday.');
    if (current === week) return read;
    const navigation = ctx.page.getByRole('button', { name: current > week ? 'Previous' : 'Next', exact: true });
    await navigation.click();
    await ctx.page.waitForFunction(({ element, current }) => !element.textContent.includes(current), { element: await submit.elementHandle(), current });
  }
  requireDemo(false, 'WEEK_NOT_VISIBLE', 'The configured week is outside the bounded navigation range.');
}

async function weekRows(read, employeeId, week) {
  return read('entries', { employeeId, fromDate: week, toDate: dateAfter(week, 6), limit: 100 });
}
const entryExpected = entry => ({ entryId: entry.id, ...entry });

async function fillEntry(ctx, dialog, { workDate, hours, description }) {
  const project = ctx.state.resources.project;
  const task = ctx.state.resources.projectTask;
  requireDemo(task.projectCode === project.code && ctx.state.resources.projectAllocation.projectCode === project.code && ctx.state.resources.projectAllocation.employeeId === ctx.config.projects.employeeId, 'DEPENDENCY_MISMATCH', 'The confirmed task and allocation must belong to this project and employee.');
  const dateInput = dialog.getByLabel('Work Date', { exact: true });
  const min = await dateInput.getAttribute('min');
  const max = await dateInput.getAttribute('max');
  requireDemo(min && max && min <= workDate && workDate <= max, 'DATE_NOT_EDITABLE', 'The configured work date is outside the current company edit policy.');
  await ctx.presenter.fill(dateInput, workDate, 'Choose an eligible work date in the selected week.');
  await ctx.presenter.fill(dialog.getByLabel('Hours', { exact: true }), hours, 'Enter the hours worked.');
  await selectCode(ctx, dialog.getByLabel('Project', { exact: true }), project.code, 'Choose the assigned project by its confirmed code.');
  await selectCode(ctx, dialog.getByLabel('Task Type', { exact: true }), task.code, 'Choose this project’s confirmed task type.');
  await ctx.presenter.fill(dialog.getByPlaceholder('Optional detail', { exact: true }), description, 'Add a short run-marked description of the work.');
}

async function saveEntry(ctx, { id, workDate, hours, notes }) {
  const project = ctx.state.resources.project;
  const task = ctx.state.resources.projectTask;
  const description = `[task:${task.code}] ${notes}`;
  const input = { ...(id ? { id } : {}), workDate, hoursWorked: hours, projectCode: project.code, description };
  const field = id ? 'updateTimesheetEntry' : 'createTimesheetEntry';
  const dialog = ctx.page.getByRole('dialog', { name: id ? 'Edit Entry' : 'Add Entry', exact: true });
  await fillEntry(ctx, dialog, { workDate, hours, description: notes });
  const expected = { ...(id ? { id } : {}), workDate, hours, projectCode: project.code, description };
  const row = await captureWorkflowWrite(ctx, {
    field, expectedVariables: { input },
    click: async () => {
      const save = dialog.getByRole('button', { name: id ? 'Save Changes' : 'Submit Entry', exact: true });
      await enabled(save, ctx.config.timeoutMs);
      await ctx.presenter.click(save, id ? 'Save changes to this exact draft entry.' : 'Save the draft entry for this work date.');
    },
    verify: async body => {
      const saved = verifyEntry(body, field, expected);
      const evidence = { ...expected, entryId: saved.id, weekStartDate: weekOf(workDate) };
      verifyWeekEntries(await weekRows(ctx.workflowRead, ctx.config.projects.employeeId, evidence.weekStartDate), evidence);
      return saved;
    },
  });
  await dialog.waitFor({ state: 'hidden' });
  return { id: row.id, ...expected, employeeId: ctx.config.projects.employeeId, weekStartDate: weekOf(workDate), taskCode: task.code, notes };
}

async function createEntry(ctx, workDate, suffix) {
  const read = await employeeWorkspace(ctx, workDate);
  const data = ctx.config.projects;
  requireDemo((await weekRows(read, data.employeeId, weekOf(workDate))).length === 0, 'WEEK_NOT_EMPTY', 'This workflow requires an otherwise empty week, so unrelated work cannot be submitted.');
  const add = anchor(ctx.page, 'timesheet.add-entry');
  await enabled(add, ctx.config.timeoutMs);
  await ctx.presenter.click(add, 'Add one entry to this otherwise empty demo week.');
  return saveEntry(ctx, { workDate, hours: data.hours, notes: `${data.notes} [${ctx.state.runTag}] [${suffix}]` });
}

export async function recordTimesheetEntry(ctx) {
  let entry = await createEntry(ctx, ctx.config.projects.workDate, 'approval');
  retain(ctx, 'timesheetEntry', entry);
  // Only one entry exists in this exact week. A wrong UI selection is still blocked by the entry-ID guard.
  const edit = ctx.page.locator('button[title="Edit Entry"]:visible').filter({ hasText: entry.projectCode });
  await edit.waitFor({ state: 'visible' });
  requireDemo(await edit.count() === 1, 'ENTRY_AMBIGUOUS', 'The confirmed draft entry is not uniquely editable in the selected week.');
  await ctx.presenter.click(edit, 'Open this exact draft entry to change its recorded hours.');
  entry = await saveEntry(ctx, { ...entry, hours: ctx.config.projects.editedHours });
  retain(ctx, 'timesheetEntry', entry);
  await ctx.presenter.show('The saved draft entry now shows the updated hours in this week.', anchor(ctx.page, 'timesheet.entries'));
}

async function submitWeek(ctx, entry, resource) {
  requireDemo(entry.employeeId === ctx.config.projects.employeeId && entry.workDate === (resource === 'timesheetBatch' ? ctx.config.projects.workDate : ctx.config.projects.rejectionWorkDate), 'ENTRY_CONTEXT_MISMATCH', 'The retained entry does not match this configured employee and week.');
  const read = await employeeWorkspace(ctx, entry.workDate);
  verifyWeekEntries(await weekRows(read, entry.employeeId, entry.weekStartDate), entryExpected(entry));
  requireDemo(!(await read('batches', { limit: 80 })).some(row => row.employeeId === entry.employeeId && row.weekStartDate === entry.weekStartDate), 'WEEK_ALREADY_SUBMITTED', 'This week already has a batch. Reconcile it instead of resubmitting.');
  const submit = anchor(ctx.page, 'timesheet.submit-week');
  await enabled(submit, ctx.config.timeoutMs);
  const batch = await captureWorkflowWrite(ctx, {
    field: 'submitTimesheetWeek', expectedVariables: { weekStartDate: entry.weekStartDate },
    click: () => ctx.presenter.click(submit, 'Submit only this verified week and its intended demo entry for approval.'),
    verify: async body => {
      const result = verifyWeek(body, { employeeId: entry.employeeId, weekStartDate: entry.weekStartDate });
      const saved = exactBatch(await read('batches', { limit: 80 }), expectedBatch(result));
      requireDemo(saved.status === 'PENDING', 'SUBMISSION_UNCONFIRMED', 'The exact submitted batch is not pending on read-back.');
      verifySubmittedEntries(await weekRows(read, entry.employeeId, entry.weekStartDate), entry, result.id);
      if (resource === 'timesheetRejectionBatch') requireDemo(result.id !== ctx.state.resources.timesheetBatch.id, 'BATCH_REUSED', 'Approval and rejection must use different batches.');
      return result;
    },
  });
  retain(ctx, resource, { ...batch, entryId: entry.id });
  await ctx.presenter.show('The exact week is submitted and is awaiting its approval workflow.', anchor(ctx.page, 'timesheet.entries'));
}
export async function recordTimesheetSubmit(ctx) { await submitWeek(ctx, ctx.state.resources.timesheetEntry, 'timesheetBatch'); }
export async function recordTimesheetRejectionSubmit(ctx) {
  const first = ctx.state.resources.timesheetBatch;
  requireDemo(first.weekStartDate !== weekOf(ctx.config.projects.rejectionWorkDate), 'WEEK_REUSED', 'Rejection must use a separate configured week.');
  const entry = await createEntry(ctx, ctx.config.projects.rejectionWorkDate, 'rejection');
  retain(ctx, 'timesheetRejectionEntry', entry);
  await submitWeek(ctx, entry, 'timesheetRejectionBatch');
}

async function visibleBatch(ctx, row) {
  const label = row.employeeName && row.employeeCode ? `${row.employeeName} (${row.employeeCode})` : row.employeeName || row.employeeCode;
  requireDemo(label === ctx.config.projects.employeeLabel, 'BATCH_EMPLOYEE_MISMATCH', 'The actual batch employee label differs from the configured demo employee.');
  const visible = ctx.page.getByRole('row').filter({ has: ctx.page.getByRole('cell', { name: label, exact: true }) }).filter({ has: ctx.page.getByRole('cell', { name: row.weekStartDate, exact: true }) });
  await visible.waitFor({ state: 'visible' });
  requireDemo(await visible.count() === 1, 'BATCH_AMBIGUOUS', 'The exact employee and week are not unique in the visible queue.');
  return visible;
}
async function reviewContext(ctx, resource) {
  const read = await openWorkflow(ctx, '/hr/timesheets', 'hr-timesheets.filters');
  const viewer = await read('viewer');
  requireDemo(isId(viewer), 'REVIEWER_UNRESOLVED', 'The current reviewer must resolve to an actual employee.');
  const target = verifyReviewTarget(await read('batches', { limit: 80 }), expectedBatch(resource), viewer);
  return { target, row: await visibleBatch(ctx, target), read };
}
async function showReviewOutcome(ctx, expected, caption) {
  await ctx.page.getByRole('button', { name: 'All', exact: true }).click();
  const current = exactBatch(await ctx.workflowRead('batches', { limit: 80 }), expectedBatch(expected));
  const row = await visibleBatch(ctx, current);
  await ctx.presenter.show(caption, row);
}
export async function recordTimesheetApprove(ctx) {
  const resource = ctx.state.resources.timesheetBatch;
  const { target, row, read } = await reviewContext(ctx, resource);
  const approve = row.locator('[data-tour-anchor="hr-timesheets.approve-trigger"]');
  await enabled(approve, ctx.config.timeoutMs);
  const result = await captureWorkflowWrite(ctx, {
    field: 'approveTimesheetWeekBatch', expectedVariables: { id: resource.id, expectedWorkflowStepId: target.pendingApprovalStepId },
    click: () => ctx.presenter.click(approve, 'Approve this exact employee’s submitted week at your current workflow step.'),
    verify: async body => {
      const saved = verifyApproval(body, expectedBatch(resource));
      const current = exactBatch(await read('batches', { limit: 80 }), expectedBatch(resource));
      requireDemo(current.status === saved.status, 'APPROVAL_UNCONFIRMED', 'The exact batch status does not match the approval read-back.');
      return saved;
    },
  });
  retain(ctx, 'timesheetApproval', { ...resource, status: result.status, final: result.final, reviewedStepId: target.pendingApprovalStepId });
  await showReviewOutcome(ctx, resource, result.final ? 'The exact timesheet week is approved.' : 'Your approval step is recorded. Another approver is still required.');
}
export async function recordTimesheetReject(ctx) {
  const resource = ctx.state.resources.timesheetRejectionBatch;
  const approved = ctx.state.resources.timesheetBatch;
  requireDemo(resource.id !== approved.id && resource.weekStartDate !== approved.weekStartDate, 'BATCH_REUSED', 'Rejection must target a separate batch and week.');
  const { target, row, read } = await reviewContext(ctx, resource);
  await ctx.presenter.click(row.locator('[data-tour-anchor="hr-timesheets.reject-trigger"]'), 'Review this separate submitted week before rejecting it.');
  const dialog = ctx.page.getByRole('dialog', { name: 'Reject Timesheet Week', exact: true });
  const reason = `${ctx.config.projects.rejectionReason} [${ctx.state.runTag}]`;
  await ctx.presenter.fill(dialog.getByLabel('Reason (Optional)', { exact: true }), reason, 'Explain the correction required for this week.');
  await captureWorkflowWrite(ctx, {
    field: 'rejectTimesheetWeekBatch', expectedVariables: { id: resource.id, expectedWorkflowStepId: target.pendingApprovalStepId, rejectionReason: reason },
    click: () => ctx.presenter.click(dialog.getByRole('button', { name: 'Confirm Reject', exact: true }), 'Confirm rejection for this exact batch and workflow step.'),
    verify: async body => {
      verifyBoolean(body, 'rejectTimesheetWeekBatch');
      const current = exactBatch(await read('batches', { limit: 80 }), expectedBatch(resource));
      requireDemo(current.status === 'REJECTED', 'REJECTION_UNCONFIRMED', 'A true response alone is insufficient: this exact batch must read back as rejected.');
      return current;
    },
  });
  retain(ctx, 'timesheetRejection', { ...resource, status: 'REJECTED', reviewedStepId: target.pendingApprovalStepId });
  await showReviewOutcome(ctx, resource, 'This separate timesheet week is rejected and needs the stated correction.');
}
