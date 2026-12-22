import { useState } from 'react';

import {
  TrainingAdministrationDocument,
  type TrainingAdministrationQuery,
} from '../../../api/training/graphql';
import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';

import { TrainingAssignmentEditor } from './TrainingAssignmentEditor';
import { TrainingFeedback, TrainingPagination, TrainingListStatus } from './TrainingFeedback';
import { TrainingProgrammeEditor } from './TrainingProgrammeEditor';
import type { TrainingProgramme } from './trainingTypes';
import { useTrainingData } from './useTrainingData';

type Editor = { kind: 'publish' | 'assign'; programme?: TrainingProgramme };
const ActiveEditor = ({
  editor,
  data,
  refresh,
  close,
}: {
  editor: Editor | null;
  data: TrainingAdministrationQuery | null;
  refresh: () => void;
  close: () => void;
}) => {
  if (!editor || !data) return null;
  if (editor.kind === 'publish')
    return (
      <TrainingProgrammeEditor
        key={editor.programme?.id ?? 'new'}
        tasks={data.trainingContentTasks}
        programme={editor.programme}
        refresh={refresh}
        close={close}
      />
    );
  if (editor.programme)
    return (
      <TrainingAssignmentEditor programme={editor.programme} refresh={refresh} close={close} />
    );
  return null;
};

export const TrainingProgrammes = () => {
  const [offset, setOffset] = useState(0);
  const [editor, setEditor] = useState<Editor | null>(null);
  const load = useTrainingData<TrainingAdministrationQuery>(TrainingAdministrationDocument, offset);
  const rows = load.data?.trainingProgrammes ?? [];
  return (
    <div className="space-y-4">
      <p>
        Published programmes are immutable. New versions apply only to newly created assignments;
        existing assignments keep their pinned material.
      </p>
      <TrainingFeedback error={load.error} />
      {load.error && <Button onClick={load.refresh}>Retry</Button>}
      <Button
        disabled={!load.data || Boolean(editor)}
        onClick={() => setEditor({ kind: 'publish' })}
      >
        Create programme
      </Button>
      <ActiveEditor
        editor={editor}
        data={load.data}
        refresh={load.refresh}
        close={() => setEditor(null)}
      />
      <TrainingListStatus
        loading={load.loading}
        error={load.error}
        count={rows.length}
        empty="No published programmes."
      />
      {rows.map((programme) => (
        <Card key={programme.id} title={programme.title}>
          <p>
            {programme.code} · version {programme.version} · {programme.mode} ·{' '}
            {programme.steps.length} ordered steps
          </p>
          <ol>
            {programme.steps.map((step) => (
              <li key={step.id}>
                {step.ordinal}. {step.title} {step.required ? '(required)' : '(optional)'}{' '}
                {step.unavailableReason}
              </li>
            ))}
          </ol>
          <Button
            variant="outline"
            disabled={Boolean(editor)}
            onClick={() => setEditor({ kind: 'publish', programme })}
          >
            Publish next version
          </Button>
          <Button
            disabled={Boolean(editor)}
            onClick={() => setEditor({ kind: 'assign', programme })}
          >
            Assign this version
          </Button>
        </Card>
      ))}
      <TrainingPagination
        offset={offset}
        count={rows.length}
        loading={load.loading}
        onChange={setOffset}
      />
    </div>
  );
};
