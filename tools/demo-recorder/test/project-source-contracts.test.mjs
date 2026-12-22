import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { stories } from '../src/scenarios/index.mjs';
import { workflowReads } from '../src/scenarios/project-reads.mjs';

const ids = ['project-catalogue', 'project-task', 'project-allocation', 'timesheet-entry', 'timesheet-submit', 'timesheet-approve', 'timesheet-rejection-submit', 'timesheet-reject'];
const inventory = JSON.parse(readFileSync(new URL('../../../../hrms-svc/crates/kabipay-lms/data/training-media.json', import.meta.url), 'utf8')).tasks;
test('all eight first-wave stories have concrete runners and exact dependency metadata', () => {
  for (const id of ids) {
    const story = stories.find(story => story.id === id);
    assert.equal(typeof story?.run, 'function', id);
    assert.equal(story.taskIds?.length > 0, true, id);
    for (const taskId of story.taskIds) assert.equal(inventory.some(task => task.id === taskId), true, `${id}: ${taskId}`);
    assert.equal(story.recordingStatus, 'unrecorded', id);
    assert.equal(story.enabledByDefault, false, id);
    if (id !== 'project-catalogue') assert.equal(story.requires?.length > 0, true, id);
  }
});

test('fixed read documents match the reviewed source operations without inventing fields', () => {
  const documents = ['clientOperations', 'hrWorkspace'].map(name => readFileSync(new URL(`../../../src/api/documents/${name}.graphql`, import.meta.url), 'utf8')).join('\n');
  const normalized = text => text.replace(/#[^\n]*/g, '').replace(/[\s,]/g, '');
  for (const { query } of Object.values(workflowReads)) {
    const name = query.match(/^query (\w+)/)[1];
    const start = documents.search(new RegExp(`query ${name}(?:\\s|\\()`));
    assert.notEqual(start, -1, name);
    let depth = 0;
    let end = documents.indexOf('{', start);
    for (; end < documents.length; end++) {
      if (documents[end] === '{') depth++;
      if (documents[end] === '}') { depth--; if (depth === 0) { end++; break; } }
    }
    assert.equal(normalized(query), normalized(documents.slice(start, end)), name);
  }
});
test('source-bound selectors and mutation names remain present in the actual owning UI', () => {
  const source = file => readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');
  const contracts = [
    ['src/modules/admin/timesheetCatalog/TimesheetCatalogue.tsx', ['timesheet-settings.project-catalog', 'timesheet-settings.task-catalog']],
    ['src/modules/admin/timesheetCatalog/TimesheetCatalogueContent.tsx', ['Edit name', 'Save name', 'New ${itemName} name']],
    ['src/modules/hr/HrTimesheetProjectAssignmentsPage.tsx', ['hr-timesheet-assignments.editor', 'Save Assignments']],
    ['src/modules/attendance/components/TimesheetEntryForm.tsx', ['Work Date', 'Task Type', 'Optional detail', 'Submit Entry', 'Save Changes']],
    ['src/modules/timesheet/components/TimesheetControlsCard.tsx', ['timesheet.add-entry', 'timesheet.submit-week', 'timesheet.period-view']],
    ['src/modules/hr/HrTimesheetsPage.tsx', ['hr-timesheets.approve-trigger', 'hr-timesheets.reject-trigger', 'Reject Timesheet Week', 'Confirm Reject']],
  ];
  for (const [file, selectors] of contracts) for (const selector of selectors) assert.equal(source(file).includes(selector), true, `${file}: ${selector}`);
  for (const field of ['createTimesheetProject', 'renameTimesheetProject', 'saveTimesheetTask', 'setEmployeeTimesheetProjects', 'createTimesheetEntry', 'updateTimesheetEntry', 'submitTimesheetWeek', 'approveTimesheetWeekBatch', 'rejectTimesheetWeekBatch']) assert.equal(source('src/api/documents/clientOperations.graphql').includes(`${field}(`), true, field);
});
