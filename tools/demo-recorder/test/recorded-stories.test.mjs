import assert from 'node:assert/strict';
import test from 'node:test';

import { recordedStories } from '../src/recorded-stories.mjs';

const required = { id: 'existing' };
const optional = { id: 'new', enabledByDefault: false };
const run = (tag, clips) => ({ runTag: tag, clips });
const clip = (id, status = 'complete') => ({ id, status });

test('unrecorded opt-in stories do not prevent packaging verified existing media', () => {
  const result = recordedStories([required, optional], [run('first', [clip('existing')])]);
  assert.deepEqual(result.map(item => item.story.id), ['existing']);
});

test('completed opt-in recordings are included with their exact source run', () => {
  const complete = run('newest', [clip('new'), clip('existing')]);
  const result = recordedStories([required, optional], [complete, run('older', [clip('new')])]);
  assert.deepEqual(result.map(item => item.story.id), ['existing', 'new']);
  assert.equal(result[1].run, complete);
  assert.equal(result[1].clip, complete.clips[0]);
});

test('pending or uncertain optional actions never become packaged media', () => {
  const result = recordedStories([required, optional], [
    run('uncertain', [clip('new', 'uncertain')]),
    run('pending', [clip('new', 'pending'), clip('existing')]),
  ]);
  assert.deepEqual(result.map(item => item.story.id), ['existing']);
});

test('missing required recordings continue to fail closed', () => {
  assert.throws(() => recordedStories([required, optional], [run('partial', [clip('new')])]),
    error => error.code === 'VIDEO_MISSING');
});
