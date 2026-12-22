import { useState } from 'react';

import { MyTrainingDocument, type MyTrainingQuery } from '../../../api/training/graphql';
import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';

import { TrainingFeedback, TrainingPagination } from './TrainingFeedback';
import { TrainingStep } from './TrainingStep';
import { useTrainingData } from './useTrainingData';

export const MyTraining = () => {
  const [offset, setOffset] = useState(0);
  const load = useTrainingData<MyTrainingQuery>(MyTrainingDocument, offset);
  const rows = load.data?.myTrainingAssignments ?? [];
  return (
    <div className="space-y-4">
      <p>
        Self paced steps require your explicit acknowledgement. Instructor led steps require
        independent verification.
      </p>
      <TrainingFeedback error={load.error} />
      {load.error && <Button onClick={load.refresh}>Retry</Button>}
      {load.loading && <p>Loading assigned training…</p>}
      {!load.loading && !load.error && rows.length === 0 && <p>No assigned training.</p>}
      {rows.map((assignment) => (
        <Card key={assignment.id} title={assignment.programme.title}>
          <p>
            {assignment.programme.code} · version {assignment.programme.version} ·{' '}
            {assignment.status}
          </p>
          <p>
            Required steps: {assignment.completedRequiredCount}/{assignment.requiredCount} · Due:{' '}
            {assignment.dueDate ?? 'Not set'}
          </p>
          <p>
            Planned: {assignment.plannedStartAt ?? 'Not set'} —{' '}
            {assignment.plannedEndAt ?? 'Not set'} · Facilitator:{' '}
            {assignment.facilitatorLabel ?? 'Not set'}
          </p>
          <div className="space-y-3">
            {assignment.programme.steps.map((step) => (
              <TrainingStep
                key={step.id}
                step={step}
                assignment={assignment}
                instructor={false}
                learner
                refresh={load.refresh}
              />
            ))}
          </div>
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
