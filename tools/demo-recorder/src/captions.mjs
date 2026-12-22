import { requireDemo } from './contracts.mjs';

const validText = value => typeof value === 'string' && value.trim().length > 0
  && value.length <= 4000 && !/[\u0000-\u0008\u000b-\u001f\u007f]/u.test(value);

// The encoder concatenates these exact windows. Capture-time gaps are omitted.
export function captionTimeline(scenes, windows, duration) {
  requireDemo(Array.isArray(scenes) && scenes.length > 0 && scenes.length === windows.length,
    'CAPTION_SCENES_MISSING', 'Every encoded scene must have one caption.');
  let elapsed = 0;
  let previousEnd = 0;
  const cues = windows.map(({ start, end }, index) => {
    requireDemo(Number.isFinite(start) && Number.isFinite(end) && start >= previousEnd && end > start,
      'CAPTION_BOUNDS_INVALID', 'Caption scene windows must be complete and ordered.');
    requireDemo(validText(scenes[index]?.caption), 'CAPTION_TEXT_INVALID', 'A scene caption is missing or invalid.');
    previousEnd = end;
    const cue = { start: elapsed, end: elapsed + end - start, text: scenes[index].caption.trim() };
    elapsed = cue.end;
    return cue;
  });
  requireDemo(Number.isFinite(duration) && duration > 0 && Math.abs(elapsed - duration) <= 0.05,
    'CAPTION_DURATION_MISMATCH', 'Caption timing differs from the encoded video.');
  cues[cues.length - 1].end = duration;
  return cues;
}

function timestamp(seconds) {
  const milliseconds = Math.round(seconds * 1000);
  const pad = (value, width) => String(value).padStart(width, '0');
  return `${pad(Math.floor(milliseconds / 3600000), 2)}:${pad(Math.floor(milliseconds / 60000) % 60, 2)}:${pad(Math.floor(milliseconds / 1000) % 60, 2)}.${pad(milliseconds % 1000, 3)}`;
}

export function webVtt(cues) {
  requireDemo(Array.isArray(cues) && cues.length > 0, 'CAPTIONS_EMPTY', 'Caption cues are required.');
  let end = 0;
  return `WEBVTT\n\n${cues.map((cue, index) => {
    requireDemo(Number.isFinite(cue.start) && Number.isFinite(cue.end) && cue.start >= end
      && cue.end > cue.start && validText(cue.text), 'CAPTION_INVALID', 'A caption cue is invalid.');
    end = cue.end;
    const escaped = cue.text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    return `${index + 1}\n${timestamp(cue.start)} --> ${timestamp(cue.end)}\n${escaped}\n`;
  }).join('\n')}`;
}
