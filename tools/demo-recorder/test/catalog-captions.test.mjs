import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { parseVideoGuideCatalog } from '../../../src/modules/video-guides/catalog.mjs';

const original = JSON.parse(readFileSync(new URL('../../../public/video-guides/catalog.json', import.meta.url), 'utf8'));
test('invalid media in captioned catalog is rejected through the catalog contract', () => {
  const catalog = structuredClone(original);
  catalog.videos[0].src = null;
  assert.throws(() => parseVideoGuideCatalog(catalog), /invalid guide/);
});
test('training metadata cannot silently drop caption media or substitute a content version', () => {
  const missing = structuredClone(original);
  delete missing.videos[0].captionSrc;
  assert.throws(() => parseVideoGuideCatalog(missing), /invalid guide/);
  const forged = structuredClone(original);
  forged.videos[0].contentVersion = '0'.repeat(64);
  assert.throws(() => parseVideoGuideCatalog(forged), /invalid guide/);
});
