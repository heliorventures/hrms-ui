import { requireDemo } from './contracts.mjs';

export function recordedStories(stories, manifests) {
  return stories.flatMap(story => {
    const run = manifests.find(manifest => manifest.clips.some(clip => clip.id === story.id && clip.status === 'complete'));
    if (!run && story.enabledByDefault === false) return [];
    requireDemo(run, 'VIDEO_MISSING', `No verified completed recording exists for ${story.id}.`);
    return [{ story, run, clip: run.clips.find(item => item.id === story.id && item.status === 'complete') }];
  });
}
