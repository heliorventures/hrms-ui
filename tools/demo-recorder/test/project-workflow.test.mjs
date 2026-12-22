import assert from 'node:assert/strict';
import test from 'node:test';

import {
  validateProjectStory, verifyCatalogue, verifyBoolean, verifyAssignment,
  verifyEntry, verifyWeek, verifyApproval, verifyReviewTarget, verifyWeekEntries, verifySubmittedEntries,
} from '../src/scenarios/project-contracts.mjs';

const employee = '11111111-1111-4111-8111-111111111111';
const otherEmployee = '22222222-2222-4222-8222-222222222222';
const entry = '33333333-3333-4333-8333-333333333333';
const batch = '44444444-4444-4444-8444-444444444444';
const step = '55555555-5555-4555-8555-555555555555';
const projects = {
  projectName: 'Demo project', projectRenamedName: 'Demo project reviewed',
  taskName: 'Demo task', taskRenamedName: 'Demo task reviewed', employeeId: employee,
  employeeLabel: 'Synthetic employee', expectedProjectCodes: ['PRJ001'],
  workDate: '2026-12-14', rejectionWorkDate: '2026-12-07',
  hours: '1.25', editedHours: '1.50', notes: 'Recorder demo', rejectionReason: 'Demo correction required',
};
const response = (field, value) => ({ data: { [field]: value } });

test('project story configuration requires exact data and two independent eligible weeks', () => {
  assert.doesNotThrow(() => validateProjectStory('project-catalogue', { projects }));
  for (const change of [
    { projectName: '' }, { taskName: ' ' }, { employeeId: 'invented' },
    { employeeLabel: '' }, { expectedProjectCodes: undefined },
    { expectedProjectCodes: ['PRJ001', 'PRJ001'] }, { hours: '0' }, { hours: '25' },
    { editedHours: 'NaN' }, { workDate: '2026-02-30' },
    { rejectionWorkDate: '2026-12-15' }, { rejectionReason: '' },
    { projectRenamedName: 'Demo project' }, { taskRenamedName: 'Demo task' }, { editedHours: '1.25' },
  ]) assert.throws(() => validateProjectStory('timesheet-reject', { projects: { ...projects, ...change } }));
});

test('catalogue verification retains generated identity and rejects another code or name', () => {
  const body = response('saveTimesheetTask', { code: 'TSK001', name: 'Reviewed task' });
  assert.deepEqual(verifyCatalogue(body, 'saveTimesheetTask', { code: 'TSK001', name: 'Reviewed task' }), body.data.saveTimesheetTask);
  assert.throws(() => verifyCatalogue(body, 'saveTimesheetTask', { code: 'TSK002', name: 'Reviewed task' }));
  assert.throws(() => verifyCatalogue(body, 'saveTimesheetTask', { name: 'Someone else' }));
  assert.throws(() => verifyCatalogue({ ...body, errors: [{ message: 'Denied' }] }, 'saveTimesheetTask', { name: 'Reviewed task' }));
  assert.throws(() => verifyCatalogue({ ...body, errors: {} }, 'saveTimesheetTask', { code: 'TSK001', name: 'Reviewed task' }));
  assert.throws(() => verifyCatalogue(response('createTimesheetProject', { name: 'Demo' }), 'createTimesheetProject', { name: 'Demo' }));
});

test('Boolean mutations need true and allocation read-back must preserve the exact set', () => {
  assert.equal(verifyBoolean(response('setEmployeeTimesheetProjects', true), 'setEmployeeTimesheetProjects'), true);
  for (const value of [false, null, 'true', {}]) assert.throws(() => verifyBoolean(response('setEmployeeTimesheetProjects', value), 'setEmployeeTimesheetProjects'));
  assert.deepEqual(verifyAssignment(['PRJ002', 'PRJ001'], ['PRJ001', 'PRJ002']), ['PRJ001', 'PRJ002']);
  assert.throws(() => verifyAssignment(['PRJ002'], ['PRJ001', 'PRJ002']));
  assert.throws(() => verifyAssignment(['PRJ001', 'PRJ001'], ['PRJ001']));
});

test('entry and week results bind work, project, actor and returned server identity', () => {
  const expected = { id: entry, workDate: '2026-12-14', hours: '1.50', projectCode: 'PRJ001' };
  const row = { id: entry, workDate: expected.workDate, hoursWorked: '1.5', projectCode: 'PRJ001', status: 'DRAFT' };
  assert.equal(verifyEntry(response('updateTimesheetEntry', row), 'updateTimesheetEntry', expected).id, entry);
  for (const change of [{ id: batch }, { workDate: '2026-12-15' }, { projectCode: 'OTHER' }, { hoursWorked: '2' }])
    assert.throws(() => verifyEntry(response('updateTimesheetEntry', { ...row, ...change }), 'updateTimesheetEntry', expected));
  const week = { id: batch, employeeId: employee, weekStartDate: '2026-12-14', status: 'PENDING', workflowInstanceId: step };
  assert.equal(verifyWeek(response('submitTimesheetWeek', week), { employeeId: employee, weekStartDate: '2026-12-14' }).id, batch);
  for (const change of [{ employeeId: otherEmployee }, { weekStartDate: '2026-12-07' }, { status: 'APPROVED' }])
    assert.throws(() => verifyWeek(response('submitTimesheetWeek', { ...week, ...change }), { employeeId: employee, weekStartDate: '2026-12-14' }));
});

test('week submission refuses unrelated entries and a locked or wrong-week entry', () => {
  const expected = { entryId: entry, workDate: '2026-12-14', projectCode: 'PRJ001', weekStartDate: '2026-12-14' };
  const row = { id: entry, workDate: expected.workDate, projectCode: 'PRJ001', status: 'DRAFT', batchId: null };
  assert.equal(verifyWeekEntries([row], expected).id, entry);
  assert.throws(() => verifyWeekEntries([row, { ...row, id: batch }], expected));
  assert.throws(() => verifyWeekEntries([{ ...row, status: 'PENDING' }], expected));
  assert.throws(() => verifyWeekEntries([{ ...row, workDate: '2026-12-07' }], expected));
  assert.throws(() => verifyWeekEntries([row, { ...row, workDate: 'invalid' }], expected));
  assert.throws(() => verifyWeekEntries([row, { ...row, workDate: '2026-12-07' }], expected));
});

test('submission read-back confirms the complete intended entry set and its exact new batch', () => {
  const expected = { id: entry, employeeId: employee, workDate: '2026-12-14', projectCode: 'PRJ001', hours: '1.5', description: '[task:TSK001] run', weekStartDate: '2026-12-14' };
  const row = { id: entry, workDate: expected.workDate, projectCode: expected.projectCode, hoursWorked: '1.50', description: expected.description, status: 'SUBMITTED', batchId: batch };
  assert.equal(verifySubmittedEntries([row], expected, batch).id, entry);
  for (const rows of [[row, { ...row, id: step }], [{ ...row, batchId: step }], [{ ...row, description: 'other work' }], [{ ...row, status: 'DRAFT' }]]) assert.throws(() => verifySubmittedEntries(rows, expected, batch));
});

test('independent review binds exact batch and current step and preserves intermediate status', () => {
  const expected = { batchId: batch, employeeId: employee, weekStartDate: '2026-12-14' };
  const row = { id: batch, employeeId: employee, weekStartDate: expected.weekStartDate, pendingApprovalStepId: step, viewerMayApprove: true, status: 'PENDING' };
  assert.equal(verifyReviewTarget([row], expected, otherEmployee).pendingApprovalStepId, step);
  assert.throws(() => verifyReviewTarget([row], expected, employee));
  for (const change of [{ id: entry }, { pendingApprovalStepId: null }, { viewerMayApprove: false }, { status: 'APPROVED' }])
    assert.throws(() => verifyReviewTarget([{ ...row, ...change }], expected, otherEmployee));
  assert.throws(() => verifyReviewTarget([row, row], expected, otherEmployee));
  assert.equal(verifyApproval(response('approveTimesheetWeekBatch', { ...row, workflowInstanceId: step }), expected).final, false);
  assert.equal(verifyApproval(response('approveTimesheetWeekBatch', { ...row, status: 'APPROVED' }), expected).final, true);
  assert.throws(() => verifyApproval(response('approveTimesheetWeekBatch', { ...row, status: 'REJECTED' }), expected));
});
