import { requireDemo } from '../contracts.mjs';
import { isId, resultOf } from './project-contracts.mjs';

const check = (condition, message) => requireDemo(condition, 'ASSET_MISMATCH', message);
const text = value => typeof value === 'string' && value.trim().length > 0 && !value.includes('\0');
const absent = value => value === undefined || value === null || value === '';
const shortText = value => text(value) && value === value.trim() && value.length <= 120;
const realDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const instant = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
const money = value => typeof value === 'string' && /^\d+(\.\d{1,2})?$/.test(value) && Number.isFinite(Number(value));
const moneyUnits = value => { const [whole, fraction = ''] = value.split('.'); return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0')); };
const moneyMatches = (actual, expected) => expected === null ? actual === null : money(actual) && money(expected) && moneyUnits(actual) === moneyUnits(expected);

export function validateAssetStory(id, config) {
  if (!['asset-configuration', 'asset-allocation', 'asset-acceptance'].includes(id)) return;
  const data = config.assets;
  check(data && isId(data.categoryId) && isId(data.employeeId), 'Configure exact category and employee UUIDs.');
  for (const field of ['categoryName', 'categoryCode', 'namePrefix', 'tagPrefix', 'employeeCode', 'employeeName']) check(shortText(data[field]), 'Configure short exact category, asset and employee labels.');
  for (const field of ['configurationInitial', 'configurationEdited']) check(text(data[field]) && [...data[field]].length <= 4000, 'Configuration must contain 1 to 4000 Unicode code points.');
  check(data.configurationInitial !== data.configurationEdited, 'The configuration edit must change the saved value.');
  check(realDate(data.allocatedOn) && (absent(data.expectedReturnOn) || (realDate(data.expectedReturnOn) && data.expectedReturnOn >= data.allocatedOn)), 'Configure real allocation/return dates in order.');
  check(absent(data.purchaseValue) || money(data.purchaseValue), 'Optional purchase value must be an exact nonnegative decimal.');
  check(absent(data.purchaseDate) || realDate(data.purchaseDate), 'Optional purchase date must be real.');
  check(absent(data.locationId) || isId(data.locationId), 'Optional location must be an exact UUID.');
  check(absent(data.locationName) || shortText(data.locationName), 'An optional location label must be exact short text.');
  check(absent(data.locationId) || shortText(data.locationName), 'A configured location requires its exact label.');
  check(absent(data.serialPrefix) || shortText(data.serialPrefix), 'An optional serial prefix must be short exact text.');
  check(absent(data.conditionAtAllocation) || (text(data.conditionAtAllocation) && [...data.conditionAtAllocation].length <= 250), 'An optional allocation condition must be short text.');
}

export function verifyAsset(body, expected, status = 'AVAILABLE') {
  const row = resultOf(body, 'upsertAsset');
  check(isId(row?.id) && (!expected.id || row.id === expected.id) && row.status === status && instant(row.updatedAt), 'The asset identity/status/version was not confirmed.');
  for (const field of ['assetCategoryId', 'name', 'assetTag', 'serialNumber', 'configurationDetails', 'purchaseDate', 'locationId']) check(row[field] === expected[field], 'A saved asset field differs from this exact intended snapshot.');
  check(moneyMatches(row.purchaseValue, expected.purchaseValue), 'The asset purchase value changed.');
  return row;
}

export function verifyAllocation(body, expected) {
  const row = resultOf(body, 'assignAssetToEmployee');
  check(isId(row?.id) && row.assetId === expected.assetId && row.employeeId === expected.employeeId && row.assetName === expected.assetName && row.status === 'ACTIVE', 'The allocation result does not confirm this asset and assignee.');
  if (expected.id) check(row.id === expected.id, 'The allocation identity differs.');
  return row;
}

function allocationRow(rows, expected) {
  check(Array.isArray(rows), 'The exact allocation read is missing.');
  const matches = rows.filter(row => row?.id === expected.id);
  check(matches.length === 1, 'The exact allocation is absent or ambiguous.');
  const row = matches[0];
  check(row.assetId === expected.assetId && row.employeeId === expected.employeeId && row.assetName === expected.assetName && row.assetTag === expected.assetTag && row.status === 'ACTIVE' && row.returnedOn === null, 'The allocation is not the current active asset/employee binding.');
  for (const field of ['allocatedOn', 'expectedReturnOn', 'conditionAtAllocation']) check(row[field] === expected[field], 'The allocation dates or condition changed.');
  return row;
}
export function verifyActiveAllocation(rows, expected, selfOnly = false) {
  const row = allocationRow(rows, expected);
  check(row.acceptedAt === null && row.acceptedByEmployeeId === null, 'This allocation already has acknowledgement evidence. Reconcile it before recording another action.');
  if (selfOnly) check(row.purchaseValue === null, 'The self-only response must redact inventory purchase value.');
  return row;
}
export function verifyAcceptance(body, expected) {
  const row = resultOf(body, 'acceptAssetAllocation');
  check(row?.id === expected.id && instant(row.acceptedAt) && row.acceptedByEmployeeId === expected.employeeId, 'Acceptance did not confirm the exact assignee and first server timestamp.');
  return { id: row.id, acceptedAt: row.acceptedAt, acceptedByEmployeeId: row.acceptedByEmployeeId };
}
export function verifyRetainedAcknowledgement(rows, expected, acknowledgement) {
  const row = allocationRow(rows, expected);
  check(acknowledgement.id === expected.id && row.acceptedAt === acknowledgement.acceptedAt && instant(row.acceptedAt) && row.acceptedByEmployeeId === expected.employeeId && row.acceptedByEmployeeId === acknowledgement.acceptedByEmployeeId && row.purchaseValue === null, 'The first acknowledgement pair changed or its self-only evidence is not confirmed.');
  return row;
}

export function verifyAssetPage(page, expected) {
  check(page && Array.isArray(page.rows) && page.pageInfo, 'The paged response is incomplete.');
  const info = page.pageInfo;
  check(Number.isSafeInteger(info.totalCount) && info.totalCount >= 0 && info.totalCount <= 1500 && info.currentPage === expected.page && info.perPage === expected.perPage && info.totalPages === Math.ceil(info.totalCount / expected.perPage), 'Pagination metadata does not match the requested complete page.');
  check(info.hasNextPage === (info.currentPage < info.totalPages) && info.hasPrevPage === (info.currentPage > 1), 'Pagination progression is inconsistent.');
  const expectedRows = Math.max(0, Math.min(info.perPage, info.totalCount - (info.currentPage - 1) * info.perPage));
  check(page.rows.length === expectedRows && page.rows.every(row => isId(row?.id ?? row?.employeeId)) && new Set(page.rows.map(row => row.id ?? row.employeeId)).size === page.rows.length, 'The page is partial or contains duplicate identities.');
  return page;
}
