import assert from 'node:assert/strict';
import test from 'node:test';
import { assetReader, readAssetPages } from '../src/scenarios/asset-reads.mjs';

const gateway = 'https://api.demo.invalid/graphql';
const tenant = '11111111-1111-4111-8111-111111111111';
const employee = '22222222-2222-4222-8222-222222222222';
const row = id => ({ id: `00000000-0000-4000-8000-${String(id).padStart(12,'0')}` });
const page = (number, count, rows) => ({ rows, pageInfo: { totalCount: count, totalPages: Math.ceil(count/15), currentPage: number, perPage: 15, hasNextPage: number < Math.ceil(count/15), hasPrevPage: number > 1 } });
function context() {
  const ctx = { page: {}, runtime: { gatewayUrl: gateway, tenantId: tenant }, config: { timeoutMs: 10, allowedApiOrigins: ['https://api.demo.invalid'] } };
  const request = { url: () => gateway, method: () => 'POST', frame: () => ({ page: () => ctx.page }), postDataJSON: () => ({ query: 'query AssetAllocationsPage { assetAllocationsPage { rows { id } } }' }), allHeaders: async () => ({ authorization: 'Bearer synthetic-session', 'x-tenant-id': tenant }) };
  return {ctx, request};
}

test('asset reads reuse the exact context and permit only fixed SELF variables for the assignee', async () => {
  const {ctx, request} = context();
  const read = await assetReader(ctx, request);
  ctx.page.request = { post: async (url, options) => {
    assert.equal(url, gateway);
    assert.equal(options.maxRedirects, 0);
    assert.equal(options.data.variables.selfOnly, true);
    assert.equal(options.data.variables.employeeId, employee);
    assert.equal(options.data.query.startsWith('query AssetAllocationsPage'), true);
    return { ok: () => true, url: () => gateway, json: async () => ({ data: { assetAllocationsPage: page(1,1,[row(1)]) } }) };
  } };
  const variables = {page:{page:1,perPage:15},search:'DEMO-run',employeeId:employee,status:'ACTIVE',selfOnly:true};
  assert.equal((await read('allocations',variables)).rows.length,1);
  await assert.rejects(read('allocations',{...variables,employeeId:null}),{code:'READ_NOT_ALLOWED'});
  await assert.rejects(read('allocations',{...variables,query:'mutation Inject { acceptAssetAllocation }'}),{code:'READ_NOT_ALLOWED'});
  await assert.rejects(read('arbitrary'),{code:'READ_NOT_ALLOWED'});
});

test('asset page reader verifies whole bounded snapshots and never accepts changed or duplicate pages', async () => {
  const first = Array.from({length:15},(_,i)=>row(i+1));
  const calls = [];
  const read = async (_kind,variables) => { calls.push(variables.page.page); return variables.page.page === 1 ? page(1,16,first) : page(2,16,[row(16)]); };
  assert.equal((await readAssetPages(read,'inventory',{search:'DEMO-run',categoryId:null,status:null})).length,16);
  assert.deepEqual(calls,[1,2]);
  for (const second of [page(2,16,[row(1)]),page(2,17,[row(16),row(17)])]) {
    await assert.rejects(readAssetPages(async (_kind,variables)=>variables.page.page===1?page(1,16,first):second,'inventory',{search:'DEMO-run',categoryId:null,status:null}));
  }
});
