import { useState } from 'react';

import {
  ArrangeTrainingAssignmentDocument,
  AssignTrainingProgrammeDocument,
} from '../../../api/training/graphql';
import Button from '../../../components/common/Button';
import Textarea from '../../../components/common/Textarea';

import {
  arrangementInput,
  initialArrangement,
  arrangementReady,
  type ArrangementFields,
} from './trainingArrangement';
import { TrainingArrangementFields } from './TrainingArrangementFields';
import { TrainingFeedback } from './TrainingFeedback';
import { TrainingPeoplePicker, type TrainingPerson } from './TrainingPeoplePicker';
import type { TrainingAssignment, TrainingProgramme } from './trainingTypes';
import { useTrainingCommand } from './useTrainingData';

export const TrainingAssignmentEditor = ({
  programme,
  assignment,
  refresh,
  close,
}: {
  programme: TrainingProgramme;
  assignment?: TrainingAssignment;
  refresh: () => void;
  close: () => void;
}) => {
  const [employees, setEmployees] = useState<TrainingPerson[]>([]);
  const [reason, setReason] = useState('');
  const [fields, setFields] = useState<ArrangementFields>(() => initialArrangement(assignment));
  const command = useTrainingCommand(refresh);
  const instructor = programme.mode === 'INSTRUCTOR_LED';
  const independent = !employees.some(
    (employee) => employee.userId === fields.facilitators[0]?.userId
  );
  const valid = arrangementReady(
    reason,
    independent,
    Boolean(assignment),
    employees.length,
    instructor,
    fields
  );
  return (
    <form
      className="space-y-3 rounded border border-line p-4"
      onSubmit={(event) => {
        event.preventDefault();
        const common = { arrangement: arrangementInput(fields), reason: reason.trim() };
        const input = assignment
          ? { ...common, assignmentId: assignment.id, expectedRevision: assignment.revision }
          : {
              ...common,
              programmeVersionId: programme.id,
              employeeIds: employees.map((employee) => employee.employeeId),
            };
        void command
          .run(
            assignment ? ArrangeTrainingAssignmentDocument : AssignTrainingProgrammeDocument,
            input
          )
          .then((saved) => {
            if (saved) close();
          });
      }}
    >
      <h3>
        {assignment ? 'Change arrangement' : 'Assign programme'}: {programme.title} · version{' '}
        {programme.version}
      </h3>
      <p>
        Assignments pin this published version. The entire explicit employee selection is accepted
        atomically.
      </p>
      {!assignment && (
        <TrainingPeoplePicker
          facilitators={false}
          selected={employees}
          onChange={setEmployees}
          disabled={command.busy}
        />
      )}
      <TrainingArrangementFields
        fields={fields}
        onChange={setFields}
        instructor={instructor}
        disabled={command.busy}
      />
      {!independent && (
        <p role="alert">Choose a facilitator independent of the selected employees.</p>
      )}
      <Textarea
        label="Arrangement reason"
        required
        maxLength={2000}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      <TrainingFeedback error={command.error} />
      <Button type="submit" busy={command.busy} disabled={!valid}>
        {assignment
          ? 'Save next arrangement revision'
          : `Assign to ${employees.length} selected employees`}
      </Button>
      <Button type="button" variant="outline" disabled={command.busy} onClick={close}>
        Close arrangement
      </Button>
    </form>
  );
};
