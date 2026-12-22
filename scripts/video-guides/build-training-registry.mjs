import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseVideoGuideCatalog } from '../../src/modules/video-guides/catalog.mjs';

import { buildTrainingRegistry } from './task-registry.mjs';
import { verifyCaptionAsset } from './caption-assets.mjs';
import { hashFile } from './media.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const catalog = parseVideoGuideCatalog(JSON.parse(await readFile(path.join(root, 'public/video-guides/catalog.json'), 'utf8')));
const registry = buildTrainingRegistry(root, catalog);
for (const task of registry.tasks) for (const version of task.versions) {
  if (await hashFile(path.join(root, 'public', version.src)) !== version.version
    || await hashFile(path.join(root, 'public', version.captionSrc)) !== path.basename(version.captionSrc, '.vtt'))
    throw new Error(`Training media digest differs: ${task.id}`);
  verifyCaptionAsset(await readFile(path.join(root, 'public', version.captionSrc), 'utf8'), version.transcript, version.durationSeconds);
}
const target = path.resolve(root, '../hrms-svc/crates/kabipay-lms/data/training-media.json');
await mkdir(path.dirname(target), { recursive: true });
await writeFile(target, `${JSON.stringify(registry, null, 2)}\n`);
console.log(JSON.stringify({ tasks: registry.tasks.length, recorded: registry.tasks.filter(task => task.versions.length).length, target }));
