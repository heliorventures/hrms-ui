import type { TrainingProgramme } from './trainingTypes';

export const TrainingMediaPlayback = ({
  media,
  title,
}: {
  media: NonNullable<TrainingProgramme['steps'][number]['media']>;
  title: string;
}) => (
  <>
    <video controls preload="metadata" className="w-full" aria-label={`Training ${title}`}>
      <source src={media.src} type="video/mp4" />
      <track
        default
        kind="captions"
        src={media.captionSrc}
        srcLang={media.language}
        label="English"
      />
    </video>
    <p>
      {media.disclosure} · {media.durationSeconds}s
    </p>
    <details>
      <summary>Transcript</summary>
      <div className="whitespace-pre-line">{media.transcript.join('\n\n')}</div>
    </details>
  </>
);
