import { useState } from 'react';

import {
  PublishTrainingProgrammeDocument,
  type TrainingAdministrationQuery,
  type TrainingStepInput,
} from '../../../api/training/graphql';
import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';
import Select from '../../../components/common/Select';
import Textarea from '../../../components/common/Textarea';

import { ProgrammeSteps } from './ProgrammeSteps';
import { TrainingFeedback } from './TrainingFeedback';
import type { TrainingProgramme } from './trainingTypes';
import { useTrainingCommand } from './useTrainingData';

export const TrainingProgrammeEditor = ({
  tasks,
  programme,
  refresh,
  close,
}: {
  tasks: TrainingAdministrationQuery['trainingContentTasks'];
  programme?: TrainingProgramme;
  refresh: () => void;
  close: () => void;
}) => {
  const [title, setTitle] = useState(programme?.title ?? '');
  const [mode, setMode] = useState(programme?.mode ?? 'SELF_PACED');
  const [reason, setReason] = useState('');
  const [steps, setSteps] = useState<TrainingStepInput[]>(
    programme?.steps.map(({ taskId, contentVersion, required }) => ({
      taskId,
      contentVersion,
      required,
    })) ?? []
  );
  const command = useTrainingCommand(refresh);
  return (
    <form
      className="space-y-3 rounded border border-line p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void command
          .run(PublishTrainingProgrammeDocument, {
            programmeId: programme?.programmeId ?? null,
            expectedVersion: programme?.version ?? 0,
            title: title.trim(),
            mode,
            steps,
            reason: reason.trim(),
          })
          .then((saved) => {
            if (saved) close();
          });
      }}
    >
      <h3>{programme ? `Publish version ${programme.version + 1}` : 'Publish new programme'}</h3>
      <p>
        Published content and existing assignments remain pinned. Revisions create a new immutable
        version.
      </p>
      <Input
        label="Programme title"
        required
        maxLength={255}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <Select
        label="Delivery and completion"
        value={mode}
        onChange={(event) => setMode(event.target.value)}
        options={[
          { value: 'SELF_PACED', label: 'Self paced — employee acknowledgement' },
          {
            value: 'INSTRUCTOR_LED',
            label: 'Instructor led — independent facilitator verification',
          },
        ]}
      />
      <ProgrammeSteps tasks={tasks} steps={steps} onChange={setSteps} />
      <Textarea
        label="Publication reason"
        required
        maxLength={2000}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      <TrainingFeedback error={command.error} notice={command.notice} />
      <Button
        type="submit"
        busy={command.busy}
        disabled={!title.trim() || !reason.trim() || !steps.some((step) => step.required)}
      >
        Publish immutable version
      </Button>
      <Button type="button" variant="outline" disabled={command.busy} onClick={close}>
        Close editor
      </Button>
    </form>
  );
};
