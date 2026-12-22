import assert from 'node:assert/strict';
import test from 'node:test';
import { captureWorkflowWrite, isReadQuery, mutationField, requireResources } from '../src/workflow-capture.mjs';
import { workflowReader } from '../src/scenarios/project-reads.mjs';

const gateway = 'https://api.demo.invalid/graphql';
const tenant = '11111111-1111-4111-8111-111111111111';
function fixture({ status = 200, responseUrl = gateway } = {}) {
  let guard;
  let predicate;
  let resolveResponse;
  const page = {
    route: async (_url, handler) => { guard = handler; },
    unroute: async () => { guard = null; },
    waitForResponse: match => { predicate = match; return new Promise(resolve => { resolveResponse = resolve; }); },
  };
  const ctx = { page, runtime: { gatewayUrl: gateway, tenantId: tenant }, config: { timeoutMs: 10, allowedApiOrigins: ['https://api.demo.invalid'] }, state: { writes: [], resources: {} }, checkpoint() {} };
  const request = (query, variables, extra = {}) => ({
    url: () => gateway, method: () => 'POST', postDataJSON: () => ({ query, variables }),
    frame: () => ({ page: () => page }),
    allHeaders: async () => ({ authorization: 'Bearer synthetic-session', 'x-tenant-id': tenant, ...extra }),
  });
  const send = async (query, variables, body, extra) => {
    const sent = request(query, variables, extra);
    let forwarded = false;
    const response = { request: () => sent, ok: () => status >= 200 && status < 300, status: () => status, url: () => responseUrl, json: async () => body };
    await guard({ request: () => sent, abort: async () => {}, fallback: async () => { throw new Error('A mutation must use explicit redirect/retry bounds'); }, fetch: async options => {
      assert.equal(options.maxRedirects, 0);
      assert.equal(options.maxRetries, 0);
      forwarded = true;
      return response;
    }, fulfill: async () => {
      if (predicate(response)) resolveResponse(response);
    } });
    return forwarded;
  };
  return { ctx, request, send, timeout: () => resolveResponse(null) };
}

test('write parser rejects aliases, multiple roots, batched operations and disguised mutations', () => {
  assert.equal(mutationField('mutation Save($id: ID!) { save(input: $id) { id status } }'), 'save');
  for (const query of ['mutation { alias: save { id } }', 'mutation { save { id } other { id } }', 'mutation { save { id } } mutation { other { id } }']) assert.equal(mutationField(query), '');
  assert.equal(mutationField('# heading\nmutation { save { id } }'), 'save');
  assert.equal(isReadQuery('query Read { viewerEmployeeId } mutation Other { save { id } }'), false);
});

test('wrong nested identity, current step, unexpected writes and context switches are blocked before forwarding', async () => {
  for (const change of [
    { field: 'other', variables: { input: { id: 'ours', expectedWorkflowStepId: 'step' } } },
    { field: 'save', variables: { input: { id: 'theirs', expectedWorkflowStepId: 'step' } } },
    { field: 'save', variables: { input: { id: 'ours', expectedWorkflowStepId: 'stale' } } },
    { field: 'save', variables: { input: { id: 'ours', expectedWorkflowStepId: 'step' } }, headers: { 'x-tenant-id': 'another-tenant' } },
    { field: 'save', variables: { input: { id: 'ours', expectedWorkflowStepId: 'step' } }, headers: { authorization: 'Bearer another-synthetic-session' } },
  ]) {
    const f = fixture();
    f.ctx.workflowRead = await workflowReader(f.ctx, f.request('query Viewer { viewerEmployeeId }', {}));
    const variables = { input: { id: 'ours', expectedWorkflowStepId: 'step' } };
    await assert.rejects(captureWorkflowWrite(f.ctx, { field: 'save', expectedVariables: variables, click: async () => { assert.equal(await f.send(`mutation { ${change.field}(input: $input) { id } }`, change.variables, {}, change.headers), false); f.timeout(); }, verify: () => assert.fail('blocked request cannot be verified') }), { code: 'WRITE_TARGET_MISMATCH' });
    assert.equal(f.ctx.state.writes[0].state, 'not-submitted');
  }
});

test('confirmed writes retain only explicit business facts; uncertainty forbids another write', async () => {
  const f = fixture();
  f.ctx.workflowRead = await workflowReader(f.ctx, f.request('query Viewer { viewerEmployeeId }', {}));
  const options = { field: 'save', expectedVariables: { input: { id: 'ours' } }, click: () => f.send('mutation { save(input: $input) { id } }', { input: { id: 'ours' } }, { data: { save: true } }), verify: body => { assert.equal(body.data.save, true); return { code: 'SERVER001' }; } };
  assert.deepEqual(await captureWorkflowWrite(f.ctx, options), { code: 'SERVER001' });
  assert.equal(f.ctx.state.writes[0].state, 'confirmed');
  assert.deepEqual(f.ctx.state.writes[0].identity, { code: 'SERVER001' });
  assert.equal(JSON.stringify(f.ctx.state).includes('synthetic-session'), false);
  await assert.rejects(captureWorkflowWrite(f.ctx, options), { code: 'WRITE_ALREADY_CONFIRMED' });
  const uncertain = fixture();
  uncertain.ctx.workflowRead = f.ctx.workflowRead;
  uncertain.ctx.state.writes.push({ state: 'uncertain' });
  await assert.rejects(captureWorkflowWrite(uncertain.ctx, options), { code: 'WRITE_RECONCILIATION_REQUIRED' });
});

test('redirected writes stay uncertain and duplicate UI transmission is never forwarded twice', async () => {
  const redirected = fixture({ status: 307 });
  redirected.ctx.workflowRead = await workflowReader(redirected.ctx, redirected.request('query Viewer { viewerEmployeeId }', {}));
  await assert.rejects(captureWorkflowWrite(redirected.ctx, { field: 'save', expectedVariables: {}, click: async () => { assert.equal(await redirected.send('mutation { save { id } }', {}, {}), true); redirected.timeout(); }, verify: () => assert.fail('redirect cannot confirm a write') }), { code: 'WRITE_UNCONFIRMED' });
  assert.equal(redirected.ctx.state.writes[0].state, 'uncertain');
  const duplicate = fixture();
  duplicate.ctx.workflowRead = await workflowReader(duplicate.ctx, duplicate.request('query Viewer { viewerEmployeeId }', {}));
  await assert.rejects(captureWorkflowWrite(duplicate.ctx, { field: 'save', expectedVariables: {}, click: async () => {
    assert.equal(await duplicate.send('mutation { save { id } }', {}, {}), true);
    assert.equal(await duplicate.send('mutation { save { id } }', {}, {}), false);
  }, verify: () => assert.fail('duplicate attempt requires reconciliation') }), { code: 'WRITE_TARGET_MISMATCH' });
  assert.equal(duplicate.ctx.state.writes[0].state, 'uncertain');
});

test('a transmitted response/read-back failure remains uncertain and errors cannot leak transport text', async () => {
  const f = fixture();
  f.ctx.workflowRead = await workflowReader(f.ctx, f.request('query Viewer { viewerEmployeeId }', {}));
  await assert.rejects(captureWorkflowWrite(f.ctx, { field: 'save', expectedVariables: {}, click: () => f.send('mutation { save { id } }', {}, {}), verify: () => { throw new Error('private transport bytes'); } }), error => error.code === 'WRITE_UNCONFIRMED' && !error.message.includes('private'));
  assert.equal(f.ctx.state.writes[0].state, 'uncertain');
});

test('read helper forwards only current same-tenant headers to fixed nonredirecting reads', async () => {
  const f = fixture();
  const read = await workflowReader(f.ctx, f.request('query Viewer { viewerEmployeeId }', {}, { cookie: 'excluded', 'x-private': 'excluded' }));
  f.ctx.page.request = { post: async (url, options) => {
    assert.equal(url, gateway);
    assert.equal(options.maxRedirects, 0);
    assert.deepEqual(Object.keys(options.headers).sort(), ['authorization', 'x-tenant-id']);
    assert.equal(options.data.query.startsWith('query ViewerEmployeeId'), true);
    return { ok: () => true, url: () => gateway, json: async () => ({ data: { viewerEmployeeId: tenant } }) };
  } };
  assert.equal(await read('viewer'), tenant);
  await assert.rejects(read('mutation'), { code: 'READ_NOT_ALLOWED' });
  await assert.rejects(read('viewer', { injected: true }), { code: 'READ_NOT_ALLOWED' });
  f.ctx.page.request.post = async () => ({ ok: () => false, url: () => 'https://elsewhere.invalid' });
  await assert.rejects(read('viewer'), { code: 'READ_UNCONFIRMED' });
  await assert.rejects(workflowReader({ ...f.ctx, config: { ...f.ctx.config, allowedApiOrigins: [] } }, f.request('query Viewer { viewerEmployeeId }', {})), { code: 'READ_TARGET_MISMATCH' });
  await assert.rejects(workflowReader(f.ctx, f.request('query Viewer { viewerEmployeeId }', {}, { 'x-tenant-id': 'different' })), { code: 'READ_CONTEXT_MISMATCH' });
});

test('partial or cap-sized week reads cannot establish complete submission evidence', async () => {
  const f = fixture();
  const read = await workflowReader(f.ctx, f.request('query Viewer { viewerEmployeeId }', {}));
  const variables = { employeeId: tenant, fromDate: '2026-12-14', toDate: '2026-12-20', limit: 100 };
  f.ctx.page.request = { post: async () => ({ ok: () => true, url: () => gateway, json: async () => ({ data: { timesheetEntries: Array(100).fill({}) } }) }) };
  await assert.rejects(read('entries', variables), { code: 'READ_INCOMPLETE' });
  f.ctx.page.request.post = async () => ({ ok: () => true, url: () => gateway, json: async () => ({ data: { timesheetEntries: [] }, errors: [{ message: 'partial' }] }) });
  await assert.rejects(read('entries', variables), { code: 'WORKFLOW_MISMATCH' });
  assert.throws(() => requireResources({ resources: { project: { name: 'no identity' } } }, [{ resource: 'project', key: 'code' }]));
});
