// Local browser acceptance only: no credentials, external origins or mutations.
import assert from 'node:assert/strict';
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseVideoGuideCatalog } from '../../src/modules/video-guides/catalog.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.join(root, 'tools/demo-recorder/.cache/browsers');
const publicRoot = path.join(root, 'public');
const catalog = parseVideoGuideCatalog(JSON.parse(readFileSync(path.join(publicRoot, 'video-guides/catalog.json'), 'utf8')));
const require = createRequire(path.join(root, 'tools/demo-recorder/package.json'));
const { chromium } = require('playwright');
const server = createServer((request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405).end(); return; }
  if (request.url === '/') {
    response.setHeader('Content-Type', 'text/html');
    response.end('<video id="guide" controls muted><track kind="captions" srclang="en" label="English"></video>');
    return;
  }
  if (!/^\/video-guides\/assets\/[a-f0-9]{64}\.(mp4|png|jpg|webp|vtt)$/.test(request.url ?? '')) { response.writeHead(404).end(); return; }
  const file = path.resolve(publicRoot, `.${request.url}`);
  if (!file.startsWith(`${publicRoot}${path.sep}`)) { response.writeHead(400).end(); return; }
  const size = statSync(file).size;
  const types = { '.mp4': 'video/mp4', '.vtt': 'text/vtt', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
  response.setHeader('Content-Type', types[path.extname(file)]);
  response.setHeader('Accept-Ranges', 'bytes');
  let start = 0, end = size - 1;
  if (request.headers.range) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range);
    if (!match) { response.writeHead(416).end(); return; }
    start = Number(match[1]); end = match[2] ? Math.min(Number(match[2]), end) : end;
    if (start > end || start >= size) { response.writeHead(416).end(); return; }
    response.statusCode = 206;
    response.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
  }
  response.setHeader('Content-Length', end - start + 1);
  if (request.method === 'HEAD') response.end();
  else createReadStream(file, { start, end }).pipe(response);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const results = [];
  for (const guide of catalog.videos) {
    assert.ok(guide.captionSrc && guide.transcript?.length, `Missing captions: ${guide.id}`);
    await page.goto(origin);
    await page.evaluate(({ src, captionSrc }) => {
      const video = document.querySelector('video');
      video.querySelector('track').src = captionSrc;
      video.textTracks[0].mode = 'hidden';
      video.src = src;
      video.load();
    }, guide);
    await page.waitForFunction(() => {
      const video = document.querySelector('video');
      return video.readyState >= 2 && video.textTracks[0].cues?.length > 0;
    }, null, { timeout: 15000 });
    const metadata = await page.evaluate(() => {
      const video = document.querySelector('video');
      return { duration: video.duration, captions: Array.from(video.textTracks[0].cues).map(cue => cue.getCueAsHTML().textContent) };
    });
    assert.ok(Math.abs(metadata.duration - guide.durationSeconds) < .05, `Browser duration differs: ${guide.id}`);
    assert.deepEqual(metadata.captions, guide.transcript, `Browser captions differ: ${guide.id}`);
    await page.evaluate(() => new Promise((resolve, reject) => {
      const video = document.querySelector('video');
      video.addEventListener('seeked', resolve, { once: true });
      video.addEventListener('error', reject, { once: true });
      video.currentTime = video.duration * .75;
    }));
    await page.evaluate(() => document.querySelector('video').play());
    await page.waitForFunction(() => { const video = document.querySelector('video'); return video.currentTime > video.duration * .75 + .05; });
    await page.evaluate(() => document.querySelector('video').pause());
    results.push({ id: guide.id, duration: metadata.duration, cues: metadata.captions.length });
  }
  console.log(JSON.stringify({ status: 'passed', checks: 'actual MP4 decode/play/seek and browser WebVTT/transcript agreement', clips: results }));
} finally {
  if (browser) await browser.close();
  server.closeAllConnections();
  server.close();
  await once(server, 'close');
}
