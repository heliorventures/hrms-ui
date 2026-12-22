import assert from 'node:assert/strict';
import test from 'node:test';

import { verifyCaptionAsset } from '../../../scripts/video-guides/caption-assets.mjs';

test('caption asset must cover the encoded duration and agree with its transcript', () => {
  const vtt = 'WEBVTT\n\n1\n00:00:00.000 --> 00:00:01.000\nOpen project\n\n2\n00:00:01.000 --> 00:00:02.500\nChoose &lt;Task&gt;\n';
  assert.doesNotThrow(() => verifyCaptionAsset(vtt, ['Open project', 'Choose <Task>'], 2.5));
  assert.throws(() => verifyCaptionAsset(vtt, ['Open payroll', 'Choose <Task>'], 2.5));
  assert.throws(() => verifyCaptionAsset(vtt, ['Open project', 'Choose <Task>'], 3));
  assert.throws(() => verifyCaptionAsset(vtt.replace('00:00:01.000 -->', '00:00:00.500 -->'), ['Open project', 'Choose <Task>'], 2.5));
});
