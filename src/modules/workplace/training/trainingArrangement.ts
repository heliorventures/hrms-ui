import type { TrainingPerson } from './TrainingPeoplePicker';
import type { TrainingAssignment } from './trainingTypes';

export interface ArrangementFields {
  dueDate: string;
  start: string;
  end: string;
  facilitators: TrainingPerson[];
}
export const arrangementInput = (fields: ArrangementFields) => ({
  dueDate: fields.dueDate || null,
  plannedStartAt: fields.start ? new Date(fields.start).toISOString() : null,
  plannedEndAt: fields.end ? new Date(fields.end).toISOString() : null,
  facilitatorUserId: fields.facilitators[0]?.userId ?? null,
});
const localTime = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
export const initialArrangement = (assignment?: TrainingAssignment): ArrangementFields => ({
  dueDate: assignment?.dueDate ?? '',
  start: localTime(assignment?.plannedStartAt),
  end: localTime(assignment?.plannedEndAt),
  facilitators: assignment?.facilitatorUserId
    ? [
        {
          employeeId: '',
          userId: assignment.facilitatorUserId,
          employeeCode: '',
          fullName: assignment.facilitatorLabel ?? 'Assigned facilitator',
        },
      ]
    : [],
});
export const arrangementReady = (
  reason: string,
  independent: boolean,
  hasAssignment: boolean,
  employeeCount: number,
  instructor: boolean,
  fields: ArrangementFields
) => {
  if (!reason.trim() || !independent) return false;
  if (!hasAssignment && employeeCount === 0) return false;
  return !instructor || (Boolean(fields.start) && fields.facilitators.length === 1);
};
