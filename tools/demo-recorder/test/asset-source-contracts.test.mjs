import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { assetStories } from '../src/scenarios/asset-stories.mjs';
import { assetReads } from '../src/scenarios/asset-reads.mjs';
import { stories } from '../src/scenarios/index.mjs';

test('exactly three unrecorded opt-in runners use existing asset task IDs and confirmed dependencies', () => {
  const tasks = JSON.parse(readFileSync(new URL('../../../../hrms-svc/crates/kabipay-lms/data/training-media.json', import.meta.url), 'utf8')).tasks;
  assert.deepEqual(assetStories.map(story=>story.id),['asset-configuration','asset-allocation','asset-acceptance']);
  for(const story of assetStories){
    assert.equal(typeof story.run,'function');
    assert.equal(story.enabledByDefault,false);
    assert.equal(story.recordingStatus,'unrecorded');
    assert.equal(story.route,'/workplace/assets');
    for(const id of story.taskIds)assert.equal(tasks.some(task=>task.id===id),true,id);
    if(story.id!=='asset-configuration')assert.equal(story.requires.length>0,true);
  }
});

test('asset registration preserves the nine default recordings and exposes only opt-in asset runners', () => {
  for (const asset of assetStories) assert.equal(stories.find(story => story.id === asset.id), asset);
  assert.deepEqual(stories.filter(story => story.enabledByDefault !== false).map(story => story.id), [
    'login', 'punch', 'attendance', 'leave-apply', 'leave-approve', 'payroll', 'expense-submit', 'travel-submit', 'expense-travel-approve',
  ]);
  assert.equal(new Set(stories.map(story => story.id)).size, stories.length);
});

test('fixed asset reads match current source documents exactly', () => {
  const source=readFileSync(new URL('../../../src/api/documents/assets.graphql',import.meta.url),'utf8');
  const normalize=text=>text.replace(/#[^\n]*/g,'').replace(/[\s,]/g,'');
  for(const {query} of Object.values(assetReads)){
    const name=query.match(/^query (\w+)/)[1];
    const start=source.search(new RegExp(`query ${name}(?:\\s|\\()`));
    assert.notEqual(start,-1,name);
    let end=source.indexOf('{',start),depth=0;
    for(;end<source.length;end++){if(source[end]==='{')depth++;if(source[end]==='}'&&--depth===0){end++;break;}}
    assert.equal(normalize(query),normalize(source.slice(start,end)),name);
  }
});

test('asset selectors bind source forms, actual SELF mode and acknowledgement result fields', () => {
  const source=file=>readFileSync(new URL(`../../../src/modules/workplace/${file}`,import.meta.url),'utf8');
  for(const [file,values]of[
    ['assets/AssetModal.tsx',['New Asset','Edit Asset','Configuration details','Save Asset']],
    ['assets/AssetInventorySection.tsx',['assets.inventory-action','Configuration','Edit']],
    ['assets/AssetAssignmentModal.tsx',['Assign Asset','Available Asset','Allocated On','Expected Return On']],
    ['assets/AssetAllocationsSection.tsx',['Accept','acceptedAt','assets.assignment-action']],
    ['assets/AssetsWorkspaceSections.tsx',['My Assets','setSelfOnly(true)','assets.sections']],
  ])for(const value of values)assert.equal(source(file).includes(value),true,`${file}:${value}`);
  const documents=readFileSync(new URL('../../../src/api/documents/assets.graphql',import.meta.url),'utf8');
  for(const field of ['upsertAsset','assignAssetToEmployee','acceptAssetAllocation','acceptedAt','acceptedByEmployeeId'])assert.equal(documents.includes(field),true);
  const resolver=readFileSync(new URL('../../../../hrms-svc/crates/kabipay-assets/src/resolvers/mutation.rs',import.meta.url),'utf8');
  assert.equal(resolver.includes('scope_for_permission(PERM_ASSETS_SELF) != Some(ScopeType::Self_)'),true);
  assert.equal(resolver.includes('resolve_viewer_employee(ctx, &db, tenant_id)'),true);
});
