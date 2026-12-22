import { isDeepStrictEqual } from 'node:util';
import { DemoError, requireDemo } from './contracts.mjs';

export function requestPayload(request) {
  try { return request.postDataJSON(); } catch { return null; }
}

const queryText = query => typeof query === 'string' ? query.replace(/#[^\n]*/g, '').trim() : '';
export const isReadQuery = query => /^(query\b|\{)/.test(queryText(query)) && !/\b(mutation|subscription)\b/.test(queryText(query).replace(/"(?:\\.|[^"\\])*"/g, ''));

// Accept one ordinary mutation root. Aliases, fragments and extra root fields fail closed.
export function mutationField(query) {
  if (!/^mutation\b/.test(queryText(query))) return null;
  const tokens = query.replace(/#[^\n]*/g, '').match(/"(?:\\.|[^"\\])*"|[_A-Za-z][_0-9A-Za-z]*|[^\s,]/g) ?? [];
  const start = tokens.indexOf('{');
  if (start < 0) return '';
  let depth = 0;
  let parens = 0;
  const fields = [];
  for (let i = start; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === '(') { parens++; continue; }
    if (token === ')') { parens--; continue; }
    if (token === '{') depth++;
    else if (token === '}') depth--;
    else if (depth === 1 && parens === 0) {
      if (!/^[_A-Za-z][_0-9A-Za-z]*$/.test(token) || tokens[i + 1] === ':') return '';
      fields.push(token);
    }
    if (depth === 0 && i < tokens.length - 1) return '';
  }
  return depth === 0 && parens === 0 && fields.length === 1 ? fields[0] : '';
}

export async function captureWorkflowWrite(ctx, { field, expectedVariables, click, verify }) {
  requireDemo(!ctx.state.writes.some(write => write.state === 'uncertain'), 'WRITE_RECONCILIATION_REQUIRED', 'A previous write is uncertain. Reconcile it before any further submission.');
  requireDemo(!ctx.state.writes.some(write => write.kind === 'project-workflow' && write.field === field && isDeepStrictEqual(write.variables, expectedVariables) && write.state === 'confirmed'), 'WRITE_ALREADY_CONFIRMED', 'This exact write was already confirmed. Use its retained resource.');
  const intent = { kind: 'project-workflow', field, variables: expectedVariables, state: 'not-submitted', requestSent: false };
  const forwarded = new Set();
  let violation = false;
  const guard = async route => {
    const request = route.request();
    const body = requestPayload(request);
    if (request.method() === 'POST' && isReadQuery(body?.query)) return route.fallback();
    let currentContext = false;
    try { currentContext = await ctx.workflowRead.assertRequest(request); } catch { /* fail closed without exposing transport/header errors */ }
    if (request.method() !== 'POST' || mutationField(body?.query) !== field || !isDeepStrictEqual(body?.variables, expectedVariables) || forwarded.size !== 0 || !currentContext) {
      violation = true;
      await route.abort('blockedbyclient');
      return;
    }
    forwarded.add(request);
    intent.requestSent = true;
    intent.state = 'uncertain';
    ctx.checkpoint();
    try {
      const response = await route.fetch({ maxRedirects: 0, maxRetries: 0, timeout: ctx.config.timeoutMs });
      if (response.url() !== ctx.runtime.gatewayUrl || (response.status() >= 300 && response.status() < 400)) {
        await route.abort('blockedbyclient');
        return;
      }
      await route.fulfill({ response });
    } catch {
      await route.abort('failed').catch(() => undefined);
    }
  };
  await ctx.page.route(ctx.runtime.gatewayUrl, guard);
  const responsePromise = ctx.page.waitForResponse(response => forwarded.has(response.request()), { timeout: ctx.config.timeoutMs }).catch(() => null);
  ctx.state.writes.push(intent);
  ctx.checkpoint();
  try {
    await click();
    requireDemo(!violation, 'WRITE_TARGET_MISMATCH', 'The UI attempted another write or target. No automatic retry is allowed.');
    const response = await responsePromise;
    requireDemo(!violation && response?.ok() && response.url() === ctx.runtime.gatewayUrl, 'WRITE_UNCONFIRMED', 'The write outcome is uncertain. Reconcile it before retrying.');
    const result = await verify(await response.json());
    requireDemo(!violation, 'WRITE_TARGET_MISMATCH', 'Another write was attempted while confirming this result. Reconcile it before continuing.');
    intent.state = 'confirmed';
    intent.identity = Object.fromEntries(['id', 'code', 'status', 'employeeId', 'weekStartDate'].filter(key => typeof result?.[key] === 'string').map(key => [key, result[key]]));
    ctx.checkpoint();
    return result;
  } catch (error) {
    ctx.checkpoint();
    if (error instanceof DemoError) throw error;
    throw new DemoError('WRITE_UNCONFIRMED', 'The write outcome could not be verified. No automatic retry was performed.');
  } finally {
    await ctx.page.unroute(ctx.runtime.gatewayUrl, guard);
  }
}

export function requireResources(state, requirements = []) {
  for (const dependency of requirements) {
    const { resource, key } = typeof dependency === 'string' ? { resource: dependency, key: 'id' } : dependency;
    requireDemo(state.resources[resource]?.[key], 'DEPENDENCY_REQUIRED', 'This walkthrough requires its exact confirmed dependency from this run or a reconciled manifest.');
  }
}
