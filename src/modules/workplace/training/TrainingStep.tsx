import { TrainingCompletion } from './TrainingCompletion';
import { TrainingMediaPlayback } from './TrainingMediaPlayback';
import type { TrainingAssignment, TrainingProgramme } from './trainingTypes';

export const TrainingStep = ({
  step,
  assignment,
  instructor,
  learner = false,
  refresh,
}: {
  step: TrainingProgramme['steps'][number];
  assignment: TrainingAssignment;
  instructor: boolean;
  learner?: boolean;
  refresh: () => void;
}) => (
  <section className="space-y-3 rounded border border-line p-3">
    <h4>
      {step.ordinal}. {step.title} {step.required ? '(required)' : '(optional)'}
    </h4>
    <p className="break-all text-xs">Pinned version: {step.contentVersion}</p>
    {step.media ? (
      <TrainingMediaPlayback media={step.media} title={step.title} />
    ) : (
      <p>{step.unavailableReason}</p>
    )}
    <TrainingCompletion
      step={step}
      assignment={assignment}
      instructor={instructor}
      learner={learner}
      refresh={refresh}
    />
  </section>
);
