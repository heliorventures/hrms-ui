import { requireDemo } from '../contracts.mjs';
import { enabled } from '../mutations.mjs';
import { captureWorkflowWrite } from '../workflow-capture.mjs';
import { verifyAssignment, verifyBoolean, verifyCatalogue } from './project-contracts.mjs';
import { readCatalogue } from './project-reads.mjs';
import { catalogueRow, openWorkflow, retain, section, selectCode, showCatalogue } from './project-ui.mjs';

async function catalogueWrite(ctx, { kind, field, variables }) {
  const saved = await captureWorkflowWrite(ctx, {
    field, expectedVariables: variables,
    click: async () => {
      const area = section(ctx, `timesheet-settings.${kind === 'projects' ? 'project' : 'task'}-catalog`);
      const button = area.getByRole('button', { name: variables.code ? 'Save name' : 'Add', exact: true });
      await enabled(button, ctx.config.timeoutMs);
      await ctx.presenter.click(button, variables.code ? 'Save the updated name for this exact system code.' : 'Add the named demo item; the system generates its code.');
    },
    verify: async body => {
      const saved = verifyCatalogue(body, field, variables);
      const rows = await readCatalogue(ctx.workflowRead, kind, variables.projectCode);
      const matches = rows.filter(row => row.code === saved.code);
      requireDemo(matches.length === 1, 'CATALOGUE_UNCONFIRMED', 'The saved catalogue code is absent or ambiguous on read-back.');
      verifyCatalogue({ data: { [field]: matches[0] } }, field, saved);
      return saved;
    },
  });
  const area = section(ctx, `timesheet-settings.${kind === 'projects' ? 'project' : 'task'}-catalog`);
  const fresh = area.getByLabel(`New ${kind === 'projects' ? 'project' : 'task'} name`, { exact: true });
  await fresh.waitFor({ state: 'visible' });
  await ctx.page.waitForFunction(element => element.value === '', await fresh.elementHandle());
  return saved;
}

export async function recordProjectCatalogue(ctx) {
  await openWorkflow(ctx, '/admin/timesheet-settings', 'timesheet-settings.project-catalog');
  const area = section(ctx, 'timesheet-settings.project-catalog');
  const data = ctx.config.projects;
  const name = `${data.projectName} [${ctx.state.runTag}]`;
  await ctx.presenter.fill(area.getByLabel('New project name', { exact: true }), name, 'Enter a demo project name. Its code is generated automatically.');
  let row = await catalogueWrite(ctx, { kind: 'projects', field: 'createTimesheetProject', variables: { name } });
  retain(ctx, 'project', row);
  const visible = await catalogueRow(ctx, area, row.code);
  await ctx.presenter.click(visible.getByRole('button', { name: 'Edit name', exact: true }), 'Edit this project using its confirmed system code.');
  const renamed = `${data.projectRenamedName} [${ctx.state.runTag}]`;
  await ctx.presenter.fill(area.getByLabel('Edit name', { exact: true }), renamed, 'Update the project display name.');
  row = await catalogueWrite(ctx, { kind: 'projects', field: 'renameTimesheetProject', variables: { code: row.code, name: renamed } });
  retain(ctx, 'project', row);
  await showCatalogue(ctx, area, row);
}

export async function recordProjectTask(ctx) {
  const project = ctx.state.resources.project;
  await openWorkflow(ctx, '/admin/timesheet-settings', 'timesheet-settings.task-catalog');
  const area = section(ctx, 'timesheet-settings.task-catalog');
  await selectCode(ctx, area.getByLabel('Project', { exact: true }), project.code, 'Choose the confirmed project for this task type.');
  await area.getByText('Loading catalogue...', { exact: true }).waitFor({ state: 'hidden' });
  const data = ctx.config.projects;
  const name = `${data.taskName} [${ctx.state.runTag}]`;
  await ctx.presenter.fill(area.getByLabel('New task name', { exact: true }), name, 'Name the task type for this project.');
  let row = await catalogueWrite(ctx, { kind: 'tasks', field: 'saveTimesheetTask', variables: { projectCode: project.code, code: null, name } });
  retain(ctx, 'projectTask', { ...row, projectCode: project.code });
  await ctx.presenter.click((await catalogueRow(ctx, area, row.code)).getByRole('button', { name: 'Edit name', exact: true }), 'Edit the exact task type in its project table.');
  const renamed = `${data.taskRenamedName} [${ctx.state.runTag}]`;
  await ctx.presenter.fill(area.getByLabel('Edit name', { exact: true }), renamed, 'Update the task display name.');
  row = await catalogueWrite(ctx, { kind: 'tasks', field: 'saveTimesheetTask', variables: { projectCode: project.code, code: row.code, name: renamed } });
  retain(ctx, 'projectTask', { ...row, projectCode: project.code });
  await showCatalogue(ctx, area, row);
}

export async function recordProjectAllocation(ctx) {
  const data = ctx.config.projects;
  const project = ctx.state.resources.project;
  const read = await openWorkflow(ctx, '/hr/timesheet-assignments', 'hr-timesheet-assignments.editor');
  const area = section(ctx, 'hr-timesheet-assignments.editor');
  const employee = area.getByLabel('Employee', { exact: true });
  const option = employee.locator('option').filter({ hasText: data.employeeLabel });
  requireDemo(await option.count() === 1 && await option.getAttribute('value') === data.employeeId && await option.textContent() === data.employeeLabel, 'ASSIGNEE_MISMATCH', 'The exact configured employee label and UUID must identify one option.');
  await selectCode(ctx, employee, data.employeeId, 'Select the exact demo employee whose project access is being changed.');
  const before = verifyAssignment(await read('assignments', { employeeId: data.employeeId }), data.expectedProjectCodes);
  requireDemo(!before.includes(project.code), 'ASSIGNMENT_ALREADY_PRESENT', 'This project was already assigned; reconcile the earlier run before another allocation.');
  const expected = [...before, project.code].sort();
  const checkbox = area.getByRole('checkbox', { name: `${project.code} — ${project.name}`, exact: true });
  await enabled(area.getByRole('button', { name: 'Save Assignments', exact: true }), ctx.config.timeoutMs);
  // Never uncheck an existing assignment. The exact outgoing union is also guarded.
  await ctx.presenter.show('Add this project while preserving every existing configured assignment.', checkbox, () => checkbox.check());
  await captureWorkflowWrite(ctx, {
    field: 'setEmployeeTimesheetProjects', expectedVariables: { employeeId: data.employeeId, projectCodes: expected },
    click: () => ctx.presenter.click(area.getByRole('button', { name: 'Save Assignments', exact: true }), 'Save project access for this exact employee.'),
    verify: async body => { verifyBoolean(body, 'setEmployeeTimesheetProjects'); return verifyAssignment(await read('assignments', { employeeId: data.employeeId }), expected); },
  });
  retain(ctx, 'projectAllocation', { id: data.employeeId, employeeId: data.employeeId, projectCode: project.code, projectCodes: expected, previousProjectCodes: before });
  await ctx.presenter.show('The saved assignment set includes the new project and all previous projects.', area);
}
