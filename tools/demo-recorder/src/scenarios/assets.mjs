import { requireDemo } from '../contracts.mjs';
import { enabled } from '../mutations.mjs';
import { captureWorkflowWrite } from '../workflow-capture.mjs';
import { verifyAsset, verifyAllocation, verifyActiveAllocation, verifyAcceptance, verifyRetainedAcknowledgement } from './asset-contracts.mjs';
import { readAssetPages } from './asset-reads.mjs';
import { assetPanel, chooseAssetOption, openAssets, openAssigneeAssets, visibleAssetRow, waitAssetCell } from './asset-ui.mjs';
import { retain } from './project-ui.mjs';

const nullable = value => value?.trim() || null;
const asResult = (field, value) => ({ data: { [field]: value } });
const inventory = (ctx, asset) => readAssetPages(ctx.workflowRead, 'inventory', { search: asset.assetTag, categoryId: asset.assetCategoryId, status: null });
const allocations = (ctx, target, selfOnly) => readAssetPages(ctx.workflowRead, 'allocations', { search: target.assetTag, employeeId: target.employeeId, status: 'ACTIVE', selfOnly });

const createInput = (data, tag) => ({
  id: null, assetCategoryId: data.categoryId, name: `${data.namePrefix} [${tag}]`, assetTag: `${data.tagPrefix}-${tag}`,
  serialNumber: data.serialPrefix ? `${data.serialPrefix}-${tag}` : null, configurationDetails: data.configurationInitial,
  purchaseValue: nullable(data.purchaseValue), purchaseDate: nullable(data.purchaseDate), locationId: nullable(data.locationId),
});
const updateInput = (asset, configurationDetails) => Object.fromEntries(['id', 'assetCategoryId', 'name', 'assetTag', 'serialNumber', 'purchaseValue', 'purchaseDate', 'locationId'].map(key => [key, asset[key]]).concat([['configurationDetails', configurationDetails]]));

async function currentAsset(ctx, expected, status = 'AVAILABLE') {
  const rows = await inventory(ctx, expected);
  requireDemo(rows.length === 1, 'ASSET_SNAPSHOT_AMBIGUOUS', 'The run-marked inventory snapshot is absent or ambiguous.');
  return verifyAsset(asResult('upsertAsset', rows[0]), expected, status);
}
async function sourceOptions(ctx) {
  const data = ctx.config.assets;
  const categories = await readAssetPages(ctx.workflowRead, 'categories', { search: data.categoryCode, activeOnly: true });
  const matches = categories.filter(row => row.id === data.categoryId && row.name === data.categoryName && row.code === data.categoryCode && row.isActive === true && row.retiredAt === null);
  requireDemo(matches.length === 1, 'ASSET_CATEGORY_MISMATCH', 'The exact active category is not confirmed.');
  if (data.locationId) {
    const locations = await ctx.workflowRead('locations', { locationLimit: 100 });
    requireDemo(locations.filter(row => row.id === data.locationId && row.name === data.locationName).length === 1, 'ASSET_LOCATION_MISMATCH', 'The exact configured location is not confirmed.');
  }
}
async function saveAsset(ctx, dialog, input) {
  const saved = await captureWorkflowWrite(ctx, {
    field: 'upsertAsset', expectedVariables: { input },
    click: async () => { const button = dialog.getByRole('button', { name: 'Save Asset', exact: true }); await enabled(button, ctx.config.timeoutMs); await ctx.presenter.click(button, 'Save this exact asset configuration.'); },
    verify: async body => { const result = verifyAsset(body, input); return currentAsset(ctx, { ...input, id: result.id }); },
  });
  retain(ctx, 'asset', saved);
  await dialog.waitFor({ state: 'hidden' });
  const row = await visibleAssetRow(ctx, 'inventory', saved.assetTag);
  await waitAssetCell(ctx, 'inventory', row, 'Configuration', saved.configurationDetails ?? '—');
  await ctx.presenter.show(saved.configurationDetails === null ? 'The configuration is explicitly cleared and saved on this exact asset.' : 'The multiline configuration is saved on this exact asset.', row);
  return saved;
}
async function editConfiguration(ctx, saved, configurationDetails) {
  const current = await currentAsset(ctx, saved);
  requireDemo(current.updatedAt === saved.updatedAt, 'ASSET_SNAPSHOT_CHANGED', 'This asset changed since the retained snapshot. Reconcile it before editing.');
  const row = await visibleAssetRow(ctx, 'inventory', saved.assetTag);
  await ctx.presenter.click(row.getByRole('button', { name: 'Edit', exact: true }), 'Edit only the newly created run-marked asset.');
  const dialog = ctx.page.getByRole('dialog', { name: 'Edit Asset', exact: true });
  await ctx.presenter.fill(dialog.getByLabel('Configuration details', { exact: true }), configurationDetails ?? '', configurationDetails === null ? 'Clear the configuration details explicitly.' : 'Update the multiline configuration details.');
  return saveAsset(ctx, dialog, updateInput(current, configurationDetails));
}

export async function recordAssetConfiguration(ctx) {
  requireDemo(!ctx.state.resources.asset, 'ASSET_ALREADY_CREATED', 'This run already retains an asset. Do not create a replacement automatically.');
  await openAssets(ctx, 'inventory');
  await sourceOptions(ctx);
  const data = ctx.config.assets;
  const input = createInput(data, ctx.state.runTag);
  requireDemo((await inventory(ctx, input)).length === 0, 'ASSET_TAG_ALREADY_EXISTS', 'The new run tag already matches inventory. Reconcile it before creating anything.');
  await ctx.presenter.click(assetPanel(ctx, 'inventory').locator('[data-tour-anchor="assets.inventory-action"]'), 'Create one new demo asset.');
  const dialog = ctx.page.getByRole('dialog', { name: 'New Asset', exact: true });
  await chooseAssetOption(ctx, dialog, { label: 'Category', search: data.categoryCode, option: `${data.categoryName} (${data.categoryCode})` });
  for (const [label, value] of [['Asset Name', input.name], ['Asset Tag', input.assetTag], ['Serial Number', input.serialNumber], ['Purchase Value', input.purchaseValue], ['Purchase Date', input.purchaseDate]]) if (value !== null) await ctx.presenter.fill(dialog.getByLabel(label, { exact: true }), value, `Enter the configured ${label.toLowerCase()}.`);
  if (input.locationId) await ctx.presenter.show('Choose the verified demo location.', dialog.getByLabel('Location', { exact: true }), () => dialog.getByLabel('Location', { exact: true }).selectOption({ value: input.locationId }));
  await ctx.presenter.fill(dialog.getByLabel('Configuration details', { exact: true }), input.configurationDetails, 'Enter short multiline asset configuration details.');
  let saved = await saveAsset(ctx, dialog, input);
  saved = await editConfiguration(ctx, saved, data.configurationEdited);
  await editConfiguration(ctx, saved, null);
}

export async function recordAssetAllocation(ctx) {
  const asset = ctx.state.resources.asset;
  const data = ctx.config.assets;
  await openAssets(ctx, 'assignments');
  const current = await currentAsset(ctx, asset);
  requireDemo(current.updatedAt === asset.updatedAt, 'ASSET_SNAPSHOT_CHANGED', 'The new asset changed before allocation.');
  const employees = await readAssetPages(ctx.workflowRead, 'employees', { search: data.employeeCode });
  requireDemo(employees.filter(row => row.employeeId === data.employeeId && row.employeeCode === data.employeeCode && row.fullName === data.employeeName && row.status === 'ACTIVE').length === 1, 'ASSET_EMPLOYEE_MISMATCH', 'The exact configured ACTIVE employee is not confirmed.');
  const input = { assetId: asset.id, employeeId: data.employeeId, allocatedOn: data.allocatedOn, expectedReturnOn: nullable(data.expectedReturnOn), conditionAtAllocation: nullable(data.conditionAtAllocation) };
  await ctx.presenter.click(assetPanel(ctx, 'assignments').locator('[data-tour-anchor="assets.assignment-action"]'), 'Allocate the newly created asset to one verified employee.');
  const dialog = ctx.page.getByRole('dialog', { name: 'Assign Asset', exact: true });
  await dialog.getByLabel('Find Available Asset', { exact: true }).fill(asset.assetTag);
  await dialog.getByRole('button', { name: 'Search', exact: true }).click();
  const select = dialog.getByLabel('Available Asset', { exact: true });
  await enabled(select, ctx.config.timeoutMs);
  await ctx.presenter.show('Choose the exact run-marked available asset.', select, () => select.selectOption({ value: asset.id }));
  await chooseAssetOption(ctx, dialog, { label: 'Employee', search: data.employeeCode, option: `${data.employeeCode} · ${data.employeeName}` });
  await ctx.presenter.fill(dialog.getByLabel('Allocated On', { exact: true }), input.allocatedOn, 'Set the actual allocation date.');
  if (input.expectedReturnOn) await ctx.presenter.fill(dialog.getByLabel('Expected Return On', { exact: true }), input.expectedReturnOn, 'Set the expected return date.');
  if (input.conditionAtAllocation) await ctx.presenter.fill(dialog.getByLabel('Condition at Allocation', { exact: true }), input.conditionAtAllocation, 'Record the condition at allocation.');
  const expected = { ...input, assetName: asset.name, assetTag: asset.assetTag };
  const saved = await captureWorkflowWrite(ctx, {
    field: 'assignAssetToEmployee', expectedVariables: { input },
    click: async () => { const button = dialog.getByRole('button', { name: 'Assign Asset', exact: true }); await enabled(button, ctx.config.timeoutMs); await ctx.presenter.click(button, 'Confirm this exact asset and employee allocation.'); },
    verify: async body => {
      const result = verifyAllocation(body, expected);
      const target = { ...expected, id: result.id };
      verifyActiveAllocation(await allocations(ctx, target, false), target);
      await currentAsset(ctx, asset, 'ASSIGNED');
      return target;
    },
  });
  retain(ctx, 'assetAllocation', saved);
  await dialog.waitFor({ state: 'hidden' });
  await ctx.presenter.show('This exact asset is actively allocated to the configured employee.', await visibleAssetRow(ctx, 'assignments', asset.assetTag));
}

export async function recordAssetAcceptance(ctx) {
  const target = ctx.state.resources.assetAllocation;
  requireDemo(target.employeeId === ctx.config.assets.employeeId, 'ASSET_ASSIGNEE_MISMATCH', 'The allocation does not match the configured assignee.');
  await openAssigneeAssets(ctx);
  verifyActiveAllocation(await allocations(ctx, target, true), target, true);
  const row = await visibleAssetRow(ctx, 'assignments', target.assetTag);
  const accept = row.getByRole('button', { name: 'Accept', exact: true });
  await enabled(accept, ctx.config.timeoutMs);
  const acknowledgement = await captureWorkflowWrite(ctx, {
    field: 'acceptAssetAllocation', expectedVariables: { allocationId: target.id },
    click: () => ctx.presenter.click(accept, 'Acknowledge receipt of the asset assigned to you.'),
    verify: async body => {
      const saved = verifyAcceptance(body, target);
      // Preserve the real first response even if its later read-back is unavailable.
      ctx.state.resources.assetAcknowledgement = { ...saved, confirmed: false, tenantId: ctx.runtime.tenantId, runTag: ctx.state.runTag };
      ctx.checkpoint();
      verifyRetainedAcknowledgement(await allocations(ctx, target, true), target, saved);
      return saved;
    },
  });
  retain(ctx, 'assetAcknowledgement', { ...acknowledgement, assetId: target.assetId, employeeId: target.employeeId });
  await openAssigneeAssets(ctx);
  verifyRetainedAcknowledgement(await allocations(ctx, target, true), target, acknowledgement);
  const savedRow = await visibleAssetRow(ctx, 'assignments', target.assetTag);
  await waitAssetCell(ctx, 'assignments', savedRow, 'Acceptance', `Accepted ${acknowledgement.acceptedAt}`);
  await ctx.presenter.show('Your first acknowledgement is saved and remains the same after reloading.', savedRow);
}
