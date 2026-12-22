import { DemoError, requireDemo } from './contracts.mjs';
import { isReadQuery, requestPayload } from './workflow-capture.mjs';
import { resultOf } from './scenarios/project-contracts.mjs';

// Only source-owned wrappers supply these fixed registries; configuration never supplies a query.
export async function createFixedWorkflowReader(ctx, uiRequest, { reads, validVariables, verifyValue }) {
  const url = new URL(ctx.runtime.gatewayUrl);
  requireDemo(ctx.config.allowedApiOrigins?.includes(url.origin) && !url.username && !url.password && !url.hash, 'READ_TARGET_MISMATCH', 'The read destination is not the verified gateway.');
  requireDemo(uiRequest.url() === url.href && uiRequest.method() === 'POST' && uiRequest.frame().page() === ctx.page && isReadQuery(requestPayload(uiRequest)?.query), 'READ_CONTEXT_MISMATCH', 'An authenticated read from the current page is required.');
  const observed = await uiRequest.allHeaders();
  requireDemo(observed['x-tenant-id'] === ctx.runtime.tenantId && /^Bearer \S+$/.test(observed.authorization ?? '') && !observed['x-login-company-id'], 'READ_CONTEXT_MISMATCH', 'The current page has no exact company-scoped authenticated read context.');
  const headers = { authorization: observed.authorization, 'x-tenant-id': ctx.runtime.tenantId };
  const read = async (kind, variables = {}) => {
    requireDemo(Object.hasOwn(reads, kind) && validVariables(kind, variables) && isReadQuery(reads[kind].query), 'READ_NOT_ALLOWED', 'Only fixed source-defined workflow reads with exact variables are permitted.');
    const contract = reads[kind];
    try {
      const response = await ctx.page.request.post(url.href, { headers, data: { query: contract.query, variables }, maxRedirects: 0, timeout: ctx.config.timeoutMs });
      requireDemo(response.ok() && response.url() === url.href, 'READ_UNCONFIRMED', 'The workflow read failed or redirected.');
      const value = resultOf(await response.json(), contract.field);
      verifyValue(kind, value, variables);
      return value;
    } catch (error) {
      if (error instanceof DemoError) throw error;
      throw new DemoError('READ_UNCONFIRMED', 'The authenticated workflow read could not be verified.');
    }
  };
  read.assertRequest = async request => {
    const current = await request.allHeaders();
    return request.url() === url.href && request.frame().page() === ctx.page && current['x-tenant-id'] === ctx.runtime.tenantId && current.authorization === headers.authorization && !current['x-login-company-id'];
  };
  return read;
}

export async function observeFixedWorkflowReader(ctx, open, createReader) {
  const request = ctx.page.waitForRequest(request => request.url() === ctx.runtime.gatewayUrl && request.method() === 'POST' && isReadQuery(requestPayload(request)?.query), { timeout: ctx.config.timeoutMs }).catch(() => null);
  await open();
  const observed = await request;
  requireDemo(observed, 'READ_CONTEXT_MISMATCH', 'The current UI emitted no authenticated workflow read.');
  return createReader(ctx, observed);
}
