const TIME = /^(\d{2}):(\d{2}):(\d{2})\.(\d{3})$/;
const seconds = value => {
  const match = TIME.exec(value);
  if (!match || Number(match[2]) > 59 || Number(match[3]) > 59) throw new Error('Invalid caption timestamp.');
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4]) / 1000;
};

export function captionTranscript(source) {
  if (typeof source !== 'string' || !source.startsWith('WEBVTT\n\n')) throw new Error('A WebVTT caption file is required.');
  return source.trim().split(/\n\s*\n/).slice(1).map(block => block.split('\n').slice(2).join('\n')
    .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&'));
}

export function verifyCaptionAsset(source, transcript, duration) {
  if (!source.startsWith('WEBVTT\n\n') || /[\u0000-\u0008\u000b-\u001f\u007f]/u.test(source)
    || !Array.isArray(transcript) || !transcript.length || !Number.isFinite(duration) || duration <= 0)
    throw new Error('Invalid caption asset or transcript.');
  const blocks = source.trim().split(/\n\s*\n/).slice(1);
  if (blocks.length !== transcript.length) throw new Error('Caption and transcript counts differ.');
  let end = 0;
  blocks.forEach((block, index) => {
    const [number, bounds, ...lines] = block.split('\n');
    const match = /^(\S+) --> (\S+)$/.exec(bounds ?? '');
    if (number !== String(index + 1) || !match) throw new Error('Invalid caption cue.');
    const start = seconds(match[1]);
    const nextEnd = seconds(match[2]);
    const text = lines.join('\n').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
    if (Math.abs(start - end) > 0.002 || nextEnd <= start || nextEnd > duration + 0.002 || text !== transcript[index])
      throw new Error('Caption timing or text differs from the recorded guide.');
    end = nextEnd;
  });
  if (Math.abs(end - duration) > 0.002) throw new Error('Caption asset does not cover the complete guide.');
}
