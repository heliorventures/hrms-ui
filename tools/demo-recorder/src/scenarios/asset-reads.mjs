import { requireDemo } from '../contracts.mjs';
import { createFixedWorkflowReader, observeFixedWorkflowReader } from '../workflow-reads.mjs';
import { verifyAssetPage } from './asset-contracts.mjs';
import { isId } from './project-contracts.mjs';

export const assetReads = Object.freeze({
  categories: { field: 'assetCategoriesPage', query: 'query AssetCategoriesPage($page: PageInput, $search: String, $activeOnly: Boolean! = true) { assetCategoriesPage(page: $page, search: $search, activeOnly: $activeOnly) { rows { id name code isActive retiredAt updatedAt } pageInfo { totalCount totalPages currentPage perPage hasNextPage hasPrevPage } } }' },
  inventory: { field: 'assetInventoryPage', query: 'query AssetInventoryPage($page: PageInput, $search: String, $categoryId: ID, $status: String) { assetInventoryPage(page: $page, search: $search, categoryId: $categoryId, status: $status) { rows { id assetCategoryId categoryName categoryCode name serialNumber configurationDetails assetTag purchaseValue purchaseDate status locationId retiredAt updatedAt } pageInfo { totalCount totalPages currentPage perPage hasNextPage hasPrevPage } } }' },
  allocations: { field: 'assetAllocationsPage', query: 'query AssetAllocationsPage($page: PageInput, $search: String, $employeeId: ID, $status: String, $selfOnly: Boolean = false) { assetAllocationsPage(page: $page, search: $search, employeeId: $employeeId, status: $status, selfOnly: $selfOnly) { rows { id assetId employeeId employeeCode employeeName assetName assetTag serialNumber purchaseValue allocatedOn expectedReturnOn conditionAtAllocation acceptedAt acceptedByEmployeeId returnedOn conditionAtReturn returnRemarks status createdAt updatedAt } pageInfo { totalCount totalPages currentPage perPage hasNextPage hasPrevPage } } }' },
  employees: { field: 'assetEmployeeOptionsPage', query: 'query AssetEmployeeOptionsPage($page: PageInput!, $search: String) { assetEmployeeOptionsPage(page: $page, search: $search) { rows { employeeId employeeCode fullName status } pageInfo { totalCount totalPages currentPage perPage hasNextPage hasPrevPage } } }' },
  locations: { field: 'assetLocationOptions', query: 'query AssetLocationOptions($locationLimit: Int! = 100) { assetLocationOptions(limit: $locationLimit) { id name } }' },
});

const keys = value => value && typeof value === 'object' ? Object.keys(value).sort().join(',') : '';
const validPage = page => keys(page) === 'page,perPage' && Number.isInteger(page.page) && page.page > 0 && page.page <= 100 && page.perPage === 15;
function validVariables(kind, variables) {
  if (kind === 'locations') return keys(variables) === 'locationLimit' && variables.locationLimit === 100;
  if (!validPage(variables.page) || typeof variables.search !== 'string' || !variables.search.trim() || variables.search.length > 250) return false;
  if (kind === 'categories') return keys(variables) === 'activeOnly,page,search' && variables.activeOnly === true;
  if (kind === 'employees') return keys(variables) === 'page,search';
  if (kind === 'inventory') return keys(variables) === 'categoryId,page,search,status' && (variables.categoryId === null || isId(variables.categoryId)) && [null, 'AVAILABLE', 'ASSIGNED'].includes(variables.status);
  return kind === 'allocations' && keys(variables) === 'employeeId,page,search,selfOnly,status' && typeof variables.selfOnly === 'boolean' && variables.status === 'ACTIVE' && (isId(variables.employeeId) || (!variables.selfOnly && variables.employeeId === null));
}
export const assetReader = (ctx, uiRequest) => createFixedWorkflowReader(ctx, uiRequest, {
  reads: assetReads, validVariables,
  verifyValue: (kind, value, variables) => {
    if (kind !== 'locations') { verifyAssetPage(value, variables.page); return; }
    requireDemo(Array.isArray(value) && value.length < 100 && value.every(row => isId(row?.id)) && new Set(value.map(row => row.id)).size === value.length, 'READ_INCOMPLETE', 'Location options are incomplete or ambiguous.');
  },
});
export const observeAssetReader = (ctx, open) => observeFixedWorkflowReader(ctx, open, assetReader);

export async function readAssetPages(read, kind, variables) {
  const result = [];
  let total;
  for (let number = 1; number <= 100; number++) {
    const requested = { page: number, perPage: 15 };
    const page = verifyAssetPage(await read(kind, { ...variables, page: requested }), requested);
    total ??= page.pageInfo.totalCount;
    requireDemo(total === page.pageInfo.totalCount && page.rows.every(row => !result.some(old => (old.id ?? old.employeeId) === (row.id ?? row.employeeId))), 'READ_AMBIGUOUS', 'The paged asset snapshot changed or repeated an identity.');
    result.push(...page.rows);
    if (!page.pageInfo.hasNextPage) {
      requireDemo(result.length === total, 'READ_INCOMPLETE', 'The complete filtered asset snapshot was not confirmed.');
      return result;
    }
  }
  requireDemo(false, 'READ_INCOMPLETE', 'Asset pagination exceeded its finite bound.');
}
