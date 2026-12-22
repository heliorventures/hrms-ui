import assert from 'node:assert/strict';
import test from 'node:test';

import { captionTimeline, webVtt } from '../src/captions.mjs';

test('caption times follow concatenated encoded scene windows, excluding capture gaps', () => {
  const cues = captionTimeline([{ caption: 'Open project' }, { caption: 'Save task' }],
    [{ start: 4, end: 6.5 }, { start: 20, end: 23.25 }], 5.75);
  assert.deepEqual(cues, [{ start: 0, end: 2.5, text: 'Open project' }, { start: 2.5, end: 5.75, text: 'Save task' }]);
  assert.match(webVtt(cues), /00:00:02\.500 --> 00:00:05\.750\nSave task/);
});
test('missing scenes, captions or invalid encoded bounds cannot produce a caption asset', () => {
  assert.throws(() => captionTimeline([{ caption: 'One' }], [], 1));
  assert.throws(() => captionTimeline([{ caption: '' }], [{ start: 0, end: 1 }], 1));
  assert.throws(() => captionTimeline([{ caption: 'One' }], [{ start: 1, end: 0 }], 1));
  assert.throws(() => captionTimeline([{ caption: 'One' }], [{ start: 0, end: 1 }], 8));
});
test('caption output preserves instructions and escapes markup as text', () => {
  assert.match(webVtt([{ start: 0, end: 1, text: 'Use <Project> & choose a task' }]), /Use &lt;Project&gt; &amp; choose a task/);
  assert.throws(() => webVtt([{ start: 0, end: 1, text: 'bad\u0000cue' }]));
});
