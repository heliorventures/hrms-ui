import { requireDemo } from '../contracts.mjs';
import { enabled } from '../mutations.mjs';
import { anchor, openView } from '../navigation.mjs';
import { observeWorkflowReader } from './project-reads.mjs';

export async function openWorkflow(ctx, route, ready) {
  ctx.workflowRead = await observeWorkflowReader(ctx, () => openView(ctx.page, ctx.config, route, ready));
  return ctx.workflowRead;
}
export function retain(ctx, key, value) {
  ctx.state.resources[key] = { ...value, confirmed: true, runTag: ctx.state.runTag, tenantId: ctx.runtime.tenantId };
  ctx.checkpoint();
  return ctx.state.resources[key];
}
export async function selectCode(ctx, locator, code, caption) {
  await enabled(locator, ctx.config.timeoutMs);
  await ctx.presenter.show(caption, locator, () => locator.selectOption({ value: code }));
}
export async function catalogueRow(ctx, section, code) {
  for (let page = 0; page < 250; page++) {
    await section.getByText('Loading catalogue...', { exact: true }).waitFor({ state: 'hidden' });
    const row = section.getByRole('row').filter({ has: ctx.page.getByRole('cell', { name: code, exact: true }) });
    if (await row.count() === 1) return row;
    requireDemo(await row.count() === 0, 'CATALOGUE_AMBIGUOUS', 'More than one visible row has the confirmed code.');
    const next = section.getByRole('button', { name: 'Next', exact: true });
    requireDemo(await next.isEnabled(), 'CATALOGUE_NOT_VISIBLE', 'The confirmed catalogue row is not visible.');
    const before = await section.getByRole('table').textContent();
    await next.click();
    await ctx.page.waitForFunction(({ element, before }) => element.textContent !== before, { element: await section.getByRole('table').elementHandle(), before });
  }
  requireDemo(false, 'CATALOGUE_NOT_VISIBLE', 'The confirmed row exceeded the bounded visible catalogue.');
}
export async function showCatalogue(ctx, section, row) {
  const visible = await catalogueRow(ctx, section, row.code);
  await visible.getByRole('cell', { name: row.name, exact: true }).waitFor({ state: 'visible' });
  await ctx.presenter.show('The saved name appears in the table with its system-generated code.', visible);
}
export const section = (ctx, name) => anchor(ctx.page, name);
