import assert from 'node:assert/strict';
import test from 'node:test';
import { validateScenarioData } from '../src/config.mjs';
import {
  validateAssetStory, verifyAsset, verifyAllocation, verifyActiveAllocation,
  verifyAcceptance, verifyRetainedAcknowledgement, verifyAssetPage,
} from '../src/scenarios/asset-contracts.mjs';

const assetId = '11111111-1111-4111-8111-111111111111';
const categoryId = '22222222-2222-4222-8222-222222222222';
const employeeId = '33333333-3333-4333-8333-333333333333';
const allocationId = '44444444-4444-4444-8444-444444444444';
const otherId = '55555555-5555-4555-8555-555555555555';
const acceptedAt = '2026-12-19T04:00:00Z';
const assets = {
  categoryId, categoryName: 'Laptop', categoryCode: 'LAP', namePrefix: 'Demo asset', tagPrefix: 'DEMO',
  configurationInitial: 'Memory: 16 GB\nStorage: 512 GB', configurationEdited: 'Memory: 32 GB\nStorage: 1 TB',
  employeeId, employeeCode: 'E001', employeeName: 'Demo Employee', allocatedOn: '2026-12-19', expectedReturnOn: '2027-01-19', conditionAtAllocation: 'New demo asset',
};
const expected = { id: assetId, assetCategoryId: categoryId, name: 'Demo asset [run]', assetTag: 'DEMO-run', serialNumber: null, purchaseValue: null, purchaseDate: null, locationId: null, configurationDetails: assets.configurationInitial };
const row = { ...expected, status: 'AVAILABLE', updatedAt: acceptedAt };
const allocation = { id: allocationId, assetId, employeeId, assetName: expected.name, assetTag: expected.assetTag, serialNumber: null, employeeName: assets.employeeName, employeeCode: assets.employeeCode, status: 'ACTIVE', allocatedOn: assets.allocatedOn, expectedReturnOn: assets.expectedReturnOn, conditionAtAllocation: assets.conditionAtAllocation, returnedOn: null, acceptedAt: null, acceptedByEmployeeId: null, purchaseValue: null };
const response = (field, value) => ({ data: { [field]: value } });

test('asset configuration binds explicit actors/dates and validates Unicode without losing multiline content', () => {
  assert.doesNotThrow(() => validateAssetStory('asset-configuration', { assets }));
  assert.doesNotThrow(() => validateAssetStory('asset-acceptance', { assets: { ...assets, configurationInitial: '💻'.repeat(4000) } }));
  for (const change of [{ categoryId: '' }, { employeeId: 'invented' }, { employeeCode: '' }, { configurationInitial: '' }, { configurationEdited: assets.configurationInitial }, { configurationInitial: '💻'.repeat(4001) }, { allocatedOn: '2026-02-30' }, { expectedReturnOn: '2026-12-18' }]) assert.throws(() => validateAssetStory('asset-allocation', { assets: { ...assets, ...change } }));
});

test('the scenario entry point rejects absent asset data and optional values with unsafe types', () => {
  assert.doesNotThrow(() => validateScenarioData('asset-configuration', { assets }));
  assert.throws(() => validateScenarioData('asset-configuration', {}));
  for (const change of [
    { expectedReturnOn: false }, { purchaseValue: 0 }, { purchaseDate: false },
    { locationId: 0 }, { locationName: 1 }, { serialPrefix: 1 },
    { serialPrefix: ' '.repeat(3) }, { conditionAtAllocation: {} },
    { conditionAtAllocation: '\0' }, { conditionAtAllocation: 'x'.repeat(251) },
  ]) assert.throws(() => validateAssetStory('asset-allocation', { assets: { ...assets, ...change } }));
  assert.doesNotThrow(() => validateAssetStory('asset-acceptance', { assets: { ...assets, expectedReturnOn: null, purchaseValue: '', purchaseDate: null, locationId: null, locationName: '', serialPrefix: null, conditionAtAllocation: null } }));
});

test('asset writes bind every preserved field and clearing requires explicit null', () => {
  assert.equal(verifyAsset(response('upsertAsset', row), expected).id, assetId);
  for (const change of [{ id: otherId }, { assetCategoryId: otherId }, { assetTag: 'another' }, { purchaseValue: '100' }, { status: 'ASSIGNED' }, { configurationDetails: null }]) assert.throws(() => verifyAsset(response('upsertAsset', { ...row, ...change }), expected));
  assert.equal(verifyAsset(response('upsertAsset', { ...row, configurationDetails: null }), { ...expected, configurationDetails: null }).configurationDetails, null);
  const omitted = { ...row }; delete omitted.configurationDetails;
  assert.throws(() => verifyAsset(response('upsertAsset', omitted), { ...expected, configurationDetails: null }));
});

test('allocation response and full active read-back bind asset, assignee and dates', () => {
  const target = { ...allocation };
  assert.equal(verifyAllocation(response('assignAssetToEmployee', allocation), target).id, allocationId);
  assert.equal(verifyActiveAllocation([allocation], target).id, allocationId);
  for (const change of [{ assetId: otherId }, { employeeId: otherId }, { status: 'RETURNED' }, { allocatedOn: '2026-12-18' }, { acceptedAt, acceptedByEmployeeId: employeeId }]) assert.throws(() => verifyActiveAllocation([{ ...allocation, ...change }], target));
  assert.throws(() => verifyActiveAllocation([allocation, allocation], target));
  assert.throws(() => verifyActiveAllocation([{ ...allocation, purchaseValue: '100' }], target, true));
});

test('acceptance needs exact assignee and server timestamp, then immutable evidence on read-back', () => {
  const acknowledged = { id: allocationId, acceptedAt, acceptedByEmployeeId: employeeId };
  assert.equal(verifyAcceptance(response('acceptAssetAllocation', acknowledged), allocation).acceptedAt, acceptedAt);
  for (const change of [{ id: otherId }, { acceptedByEmployeeId: otherId }, { acceptedAt: null }, { acceptedAt: 'invented' }]) assert.throws(() => verifyAcceptance(response('acceptAssetAllocation', { ...acknowledged, ...change }), allocation));
  const saved = { ...allocation, ...acknowledged };
  assert.equal(verifyRetainedAcknowledgement([saved], allocation, acknowledged).id, allocationId);
  for (const change of [{ acceptedAt: '2026-12-19T05:00:00Z' }, { acceptedByEmployeeId: otherId }, { status: 'RETURNED' }, { assetId: otherId }, { purchaseValue: '100' }]) assert.throws(() => verifyRetainedAcknowledgement([{ ...saved, ...change }], allocation, acknowledged));
});

test('asset page evidence rejects partial, duplicate and inconsistent pagination', () => {
  const pageInfo = { totalCount: 1, totalPages: 1, currentPage: 1, perPage: 15, hasNextPage: false, hasPrevPage: false };
  assert.equal(verifyAssetPage({ rows: [row], pageInfo }, { page: 1, perPage: 15 }).rows.length, 1);
  for (const change of [{ totalCount: 2 }, { totalPages: 2 }, { currentPage: 2 }, { hasNextPage: true }, { perPage: 100 }]) assert.throws(() => verifyAssetPage({ rows: [row], pageInfo: { ...pageInfo, ...change } }, { page: 1, perPage: 15 }));
  assert.throws(() => verifyAssetPage({ rows: [row, row], pageInfo: { ...pageInfo, totalCount: 2 } }, { page: 1, perPage: 15 }));
  assert.throws(() => verifyAssetPage({ rows: [row] }, { page: 1, perPage: 15 }));
});
