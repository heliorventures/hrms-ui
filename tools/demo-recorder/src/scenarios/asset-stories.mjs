import { recordAssetConfiguration, recordAssetAllocation, recordAssetAcceptance } from './assets.mjs';

const story = (id, file, title, role, taskId, operations, requires, run) => ({
  id, file, title, role, taskId, taskIds: [taskId], operations, requires, run,
  feature: 'EMPLOYEE', route: '/workplace/assets', description: title,
  enabledByDefault: false, recordingStatus: 'unrecorded', sourceBound: true,
});
export const assetStories = [
  story('asset-configuration', '18-asset-configuration', 'Create, edit and clear asset configuration', 'hr', 'workplace-assets-assets-management', ['upsertAsset'], [], recordAssetConfiguration),
  story('asset-allocation', '19-asset-allocation', 'Allocate the exact asset to an employee', 'hr', 'workplace-assets-assets-assignment', ['assignAssetToEmployee'], [{ resource: 'asset', key: 'id' }], recordAssetAllocation),
  story('asset-acceptance', '20-asset-acceptance', 'Acknowledge your exact asset allocation', 'employee', 'workplace-assets-assets-my-assignments', ['acceptAssetAllocation'], [{ resource: 'assetAllocation', key: 'id' }], recordAssetAcceptance),
];
