import { requireDemo } from '../contracts.mjs';
import { enabled } from '../mutations.mjs';
import { openView } from '../navigation.mjs';
import { requestPayload } from '../workflow-capture.mjs';
import { observeAssetReader } from './asset-reads.mjs';

export async function openAssets(ctx, tab) {
  ctx.workflowRead = await observeAssetReader(ctx, () => openView(ctx.page, ctx.config, `/workplace/assets?tab=${tab}`));
  await assetPanel(ctx, tab).waitFor({ state: 'visible' });
  return ctx.workflowRead;
}
export const assetPanel = (ctx, tab) => ctx.page.getByRole('tabpanel', { name: tab, exact: true });

export async function chooseAssetOption(ctx, dialog, { label, search, option }) {
  const group = dialog.getByRole('group', { name: label, exact: true });
  await ctx.presenter.click(group.getByRole('button', { name: new RegExp(`^${label}:`) }), `Choose the exact ${label.toLowerCase()} for this demo.`);
  const region = group.getByRole('region', { name: `${label} options`, exact: true });
  await region.getByRole('textbox', { name: `Search ${label.toLowerCase()}`, exact: true }).fill(search);
  const find = region.getByRole('button', { name: 'Search', exact: true });
  await enabled(find, ctx.config.timeoutMs);
  await find.click();
  const target = region.getByRole('button', { name: option, exact: true });
  await enabled(target, ctx.config.timeoutMs);
  requireDemo(await target.count() === 1, 'ASSET_OPTION_AMBIGUOUS', 'The configured option is not unique.');
  await ctx.presenter.click(target, `Select the verified ${label.toLowerCase()} record.`);
}

export async function visibleAssetRow(ctx, tab, tag) {
  const panel = assetPanel(ctx, tab);
  await panel.getByRole('textbox', { name: 'Search', exact: true }).fill(tag);
  const search = panel.getByRole('button', { name: 'Search', exact: true });
  await enabled(search, ctx.config.timeoutMs);
  await search.click();
  const row = panel.getByRole('row').filter({ hasText: tag });
  await row.waitFor({ state: 'visible' });
  requireDemo(await row.count() === 1, 'ASSET_ROW_AMBIGUOUS', 'The exact run-marked asset row is not unique.');
  return row;
}

export async function waitAssetCell(ctx, tab, row, label, expected) {
  const names = await assetPanel(ctx, tab).getByRole('columnheader').allTextContents();
  requireDemo(names.filter(name => name.trim() === label).length === 1, 'ASSET_COLUMN_MISMATCH', 'The source table column is absent or ambiguous.');
  const cell = row.getByRole('cell').nth(names.findIndex(name => name.trim() === label));
  await ctx.page.waitForFunction(({ element, expected }) => element.textContent === expected, { element: await cell.elementHandle(), expected });
  return cell;
}

export async function openAssigneeAssets(ctx) {
  // Observe the real UI request, not the private read helper, to establish the rendered SELF view.
  const selfRequest = ctx.page.waitForRequest(request => request.url() === ctx.runtime.gatewayUrl && request.method() === 'POST' && /\bassetAllocationsPage\s*\(/.test(requestPayload(request)?.query ?? '') && requestPayload(request)?.variables?.selfOnly === true, { timeout: ctx.config.timeoutMs }).catch(() => null);
  await openAssets(ctx, 'assignments');
  const view = ctx.page.getByRole('group', { name: 'Assignment view', exact: true });
  if (await view.count()) await ctx.presenter.click(view.getByRole('button', { name: 'My Assets', exact: true }), 'Open My Assets to act only on assets assigned to you.');
  const request = await selfRequest;
  requireDemo(request && await ctx.workflowRead.assertRequest(request), 'ASSET_SELF_VIEW_UNCONFIRMED', 'The actual current UI did not establish its authenticated SELF assignment view.');
}
