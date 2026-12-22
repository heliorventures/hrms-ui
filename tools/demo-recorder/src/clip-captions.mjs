import path from 'node:path';

import { captionTimeline } from './captions.mjs';
import { requireDemo } from './contracts.mjs';
import { detectSceneWindows } from './video.mjs';

export async function clipCaptions(source, clip, metadata) {
  if (clip.captionCues) return captionTimeline(
    clip.captionCues.map(cue => ({ caption: cue.text })), clip.captionCues, metadata.duration);
  requireDemo(Array.isArray(clip.captions) && clip.captions.length > 0,
    'CAPTIONS_MISSING', 'This recording has no verified scene captions.');
  const raw = path.join(path.dirname(source), 'raw', `${path.basename(source, '.mp4')}.webm`);
  const matches = [];
  // Earlier recorder versions used a caption-band marker. Both probes must
  // reproduce the encoded duration; no timing is estimated from caption count.
  for (const legacy of [false, true]) {
    try {
      const windows = await detectSceneWindows(raw, legacy);
      matches.push(captionTimeline(clip.captions.map(caption => ({ caption })), windows, metadata.duration));
    } catch (error) {
      if (!['SCENES_NOT_FOUND', 'CAPTION_SCENES_MISSING', 'CAPTION_DURATION_MISMATCH'].includes(error?.code)) throw error;
    }
  }
  requireDemo(matches.length > 0, 'CAPTION_RECOVERY_FAILED', 'Retained scene markers do not reproduce this clip. Record it again.');
  requireDemo(matches.every(cues => JSON.stringify(cues) === JSON.stringify(matches[0])),
    'CAPTION_RECOVERY_AMBIGUOUS', 'Scene marker formats disagree. Review this recording before publishing.');
  return matches[0];
}
