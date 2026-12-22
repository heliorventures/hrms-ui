import Input from '../../../components/common/Input';

import type { ArrangementFields } from './trainingArrangement';
import { TrainingPeoplePicker } from './TrainingPeoplePicker';

export const TrainingArrangementFields = ({
  fields,
  onChange,
  instructor,
  disabled,
}: {
  fields: ArrangementFields;
  onChange: (fields: ArrangementFields) => void;
  instructor: boolean;
  disabled: boolean;
}) => {
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <Input
        label="Due date"
        type="date"
        value={fields.dueDate}
        onChange={(event) => onChange({ ...fields, dueDate: event.target.value })}
      />
      <Input
        label="Planned start (your local time)"
        type="datetime-local"
        required={instructor}
        value={fields.start}
        onChange={(event) => onChange({ ...fields, start: event.target.value })}
      />
      <Input
        label="Planned end (your local time)"
        type="datetime-local"
        value={fields.end}
        min={fields.start || undefined}
        onChange={(event) => onChange({ ...fields, end: event.target.value })}
      />
      <TrainingPeoplePicker
        facilitators
        selected={fields.facilitators}
        onChange={(facilitators) => onChange({ ...fields, facilitators })}
      />
      {instructor && (
        <p>
          An active facilitator with learning administration authority and independent of every
          selected employee is required.
        </p>
      )}
    </fieldset>
  );
};
