import { useState } from 'react';

import {
  AcknowledgeTrainingStepDocument,
  VerifyTrainingStepDocument,
} from '../../../api/training/graphql';
import Button from '../../../components/common/Button';
import Checkbox from '../../../components/common/Checkbox';
import Textarea from '../../../components/common/Textarea';

import { TrainingFeedback } from './TrainingFeedback';
import type { TrainingAssignment, TrainingProgramme } from './trainingTypes';
import { useTrainingCommand } from './useTrainingData';

const canComplete = (mode: string, instructor: boolean, learner: boolean) => {
  if (instructor) return mode === 'INSTRUCTOR_LED';
  return learner && mode === 'SELF_PACED';
};
const completionReady = (
  media: unknown,
  evidence: string,
  instructor: boolean,
  acknowledged: boolean
) => Boolean(media) && Boolean(evidence.trim()) && (instructor || acknowledged);
export const TrainingCompletion = ({
  step,
  assignment,
  instructor,
  learner,
  refresh,
}: {
  step: TrainingProgramme['steps'][number];
  assignment: TrainingAssignment;
  instructor: boolean;
  learner: boolean;
  refresh: () => void;
}) => {
  const [acknowledged, setAcknowledged] = useState(false);
  const [evidence, setEvidence] = useState('');
  const command = useTrainingCommand(refresh);
  const progress = assignment.progress.find((item) => item.stepId === step.id);
  if (progress)
    return (
      <p>
        Completed: {progress.kind} · {progress.completedAt} · {progress.evidence}
      </p>
    );
  if (!canComplete(assignment.programme.mode, instructor, learner))
    return (
      <p>
        {assignment.programme.mode === 'SELF_PACED'
          ? 'Only the assigned employee can acknowledge this material.'
          : 'An independent assigned facilitator must verify this step.'}
      </p>
    );
  if (assignment.status === 'CANCELLED') return <p>Assignment cancelled; evidence is retained.</p>;
  return (
    <div className="space-y-2">
      {!instructor && (
        <Checkbox
          label="I have reviewed and understood this step"
          checked={acknowledged}
          onChange={(event) => setAcknowledged(event.target.checked)}
        />
      )}
      <Textarea
        label={instructor ? 'Verification evidence' : 'Acknowledgement note'}
        value={evidence}
        maxLength={2000}
        onChange={(event) => setEvidence(event.target.value)}
      />
      <Button
        busy={command.busy}
        disabled={!completionReady(step.media, evidence, instructor, acknowledged)}
        onClick={() => {
          void command.run(
            instructor ? VerifyTrainingStepDocument : AcknowledgeTrainingStepDocument,
            {
              assignmentId: assignment.id,
              expectedRevision: assignment.revision,
              stepId: step.id,
              acknowledged,
              evidence: evidence.trim(),
            }
          );
        }}
      >
        {instructor ? 'Verify completion' : 'Acknowledge step'}
      </Button>
      <TrainingFeedback error={command.error} notice={command.notice} />
    </div>
  );
};
