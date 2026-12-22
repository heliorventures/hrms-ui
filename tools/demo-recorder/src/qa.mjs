import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import ffmpeg from 'ffmpeg-static';

import { toolRoot } from './config.mjs';
import { safeFailure, requireDemo } from './contracts.mjs';

const folder = path.join(toolRoot, 'output', 'deliverables');
const { clips } = JSON.parse(readFileSync(path.join(folder, 'catalog.json'), 'utf8'));
requireDemo(clips.length > 0 && clips.length <= 1000, 'VIDEO_MISSING', 'Visual QA requires a non-empty published clip catalogue.');

function sheet(files, output) {
  return new Promise((resolve, reject) => {
    const filters = files.map((_, i) => `[${i}:v]scale=640:360[v${i}]`);
    if (files.length === 1) filters.push('[v0]null[out]');
    else filters.push(`${files.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${files.length}:layout=${files.map((_, i) => `${(i % 3) * 640}_${Math.floor(i / 3) * 360}`).join('|')}[out]`);
    const args = ['-hide_banner', '-loglevel', 'error', '-y', ...files.flatMap(file => ['-i', file]), '-filter_complex', filters.join(';'), '-map', '[out]', '-frames:v', '1', output];
    const child = spawn(ffmpeg, args, { windowsHide: true, stdio: 'ignore' });
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve() : reject(new Error('Contact sheet failed.')));
  });
}

try {
  const sheets = [];
  for (let offset = 0; offset < clips.length; offset += 9) {
    const page = clips.slice(offset, offset + 9);
    const suffix = offset === 0 ? '' : `-${Math.floor(offset / 9) + 1}`;
    for (const [kind, source] of [['actions', page.map(clip => clip.poster)], ['outcomes', page.map(clip => clip.file.replace('.mp4', '-last.png'))]]) {
      const file = `qa-${kind}${suffix}.png`;
      await sheet(source.map(name => path.join(folder, name)), path.join(folder, file));
      sheets.push(file);
    }
  }
  const { chromium } = await import('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
    await page.goto(new URL(`file:///${path.join(folder, 'index.html').replaceAll('\\', '/')}`).href);
    await page.screenshot({ path: path.join(folder, 'gallery-preview.png'), fullPage: true });
  } finally { await browser.close(); }
  console.log(JSON.stringify({ status: 'complete', clips:clips.length, sheets, gallery: 'output/deliverables/gallery-preview.png' }));
} catch (error) { console.error(JSON.stringify(safeFailure(error))); process.exitCode = 1; }
