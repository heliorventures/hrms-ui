import { useState } from 'react';

import {
  TrainingReportDocument,
  CancelTrainingAssignmentDocument,
  type TrainingReportQuery,
} from '../../../api/training/graphql';
import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import Textarea from '../../../components/common/Textarea';
import { useAuth } from '../../../contexts/AuthContext';

import { TrainingAssignmentEditor } from './TrainingAssignmentEditor';
import { TrainingFeedback, TrainingPagination } from './TrainingFeedback';
import { TrainingStep } from './TrainingStep';
import type { TrainingAssignment } from './trainingTypes';
import { useTrainingCommand, useTrainingData } from './useTrainingData';

const AssignmentReview = ({
  assignment,
  refresh,
}: {
  assignment: TrainingAssignment;
  refresh: () => void;
}) => {
  const { user, clientSession } = useAuth();
  const [arrange, setArrange] = useState(false);
  const [reason, setReason] = useState('');
  const command = useTrainingCommand(refresh);
  const current = assignment.status === 'ASSIGNED' || assignment.status === 'OVERDUE';
  return (
    <Card title={`${assignment.programme.title} · ${assignment.employeeLabel}`}>
      <p>
        {assignment.status} · Required: {assignment.completedRequiredCount}/
        {assignment.requiredCount} · Due: {assignment.dueDate ?? 'Not set'} · Revision{' '}
        {assignment.revision}
      </p>
      <p>
        Planned: {assignment.plannedStartAt ?? 'Not set'} — {assignment.plannedEndAt ?? 'Not set'} ·
        Facilitator: {assignment.facilitatorLabel ?? 'Not set'}
      </p>
      {current && (
        <Button variant="outline" onClick={() => setArrange(!arrange)}>
          Change arrangement
        </Button>
      )}
      {current && arrange && (
        <TrainingAssignmentEditor
          programme={assignment.programme}
          assignment={assignment}
          refresh={refresh}
          close={() => setArrange(false)}
        />
      )}
      <details>
        <summary>Material and evidence</summary>
        <div className="space-y-3">
          {assignment.programme.steps.map((step) => (
            <TrainingStep
              key={step.id}
              step={step}
              assignment={assignment}
              instructor={
                assignment.facilitatorUserId === user?.id &&
                assignment.employeeId !== clientSession?.employeeId
              }
              refresh={refresh}
            />
          ))}
        </div>
      </details>
      {current && (
        <div className="space-y-2">
          <Textarea
            label="Cancellation reason"
            value={reason}
            maxLength={2000}
            onChange={(event) => setReason(event.target.value)}
          />
          <Button
            variant="danger"
            busy={command.busy}
            disabled={!reason.trim()}
            onClick={() => {
              void command.run(CancelTrainingAssignmentDocument, {
                assignmentId: assignment.id,
                expectedRevision: assignment.revision,
                reason: reason.trim(),
              });
            }}
          >
            Cancel assignment and retain evidence
          </Button>
        </div>
      )}
      <TrainingFeedback error={command.error} notice={command.notice} />
    </Card>
  );
};
export const TrainingReport = () => {
  const [offset, setOffset] = useState(0);
  const load = useTrainingData<TrainingReportQuery>(TrainingReportDocument, offset);
  const rows = load.data?.trainingAssignments ?? [];
  return (
    <div className="space-y-4">
      <p>
        Progress records distinguish employee acknowledgement from independent facilitator
        verification. Overdue uses the company business date.
      </p>
      <TrainingFeedback error={load.error} />
      {load.error && <Button onClick={load.refresh}>Retry</Button>}
      {load.loading && <p>Loading training report…</p>}
      {!load.loading && !load.error && rows.length === 0 && <p>No training assignments.</p>}
      {rows.map((assignment) => (
        <AssignmentReview
          key={`${assignment.id}:${assignment.revision}`}
          assignment={assignment}
          refresh={load.refresh}
        />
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
