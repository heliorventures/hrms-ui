import { useState } from 'react';

import { TrainingPeopleDocument, type TrainingPeopleQuery } from '../../../api/training/graphql';
import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';

import { TrainingFeedback, TrainingPagination } from './TrainingFeedback';
import { useTrainingData } from './useTrainingData';

export type TrainingPerson = TrainingPeopleQuery['trainingPeople'][number];
export const TrainingPeoplePicker = ({
  facilitators,
  selected,
  onChange,
  disabled,
}: {
  facilitators: boolean;
  selected: TrainingPerson[];
  onChange: (people: TrainingPerson[]) => void;
  disabled?: boolean;
}) => {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const load = useTrainingData<TrainingPeopleQuery>(TrainingPeopleDocument, offset, {
    search,
    facilitators,
  });
  const rows = load.data?.trainingPeople ?? [];
  const add = (person: TrainingPerson) => onChange(facilitators ? [person] : [...selected, person]);
  return (
    <fieldset disabled={disabled} className="space-y-2 rounded border border-line p-3">
      <legend>
        {facilitators ? 'Independent facilitator' : 'Explicit employee selection (maximum 100)'}
      </legend>
      <Input
        label={facilitators ? 'Find facilitator' : 'Find employee'}
        value={search}
        maxLength={100}
        onChange={(event) => {
          setSearch(event.target.value);
          setOffset(0);
        }}
      />
      <TrainingFeedback error={load.error} />
      {load.error && (
        <Button type="button" onClick={load.refresh}>
          Retry search
        </Button>
      )}
      {selected.map((person) => (
        <div key={person.userId}>
          {person.employeeCode} — {person.fullName}{' '}
          <Button
            type="button"
            variant="quiet"
            onClick={() => onChange(selected.filter((item) => item.userId !== person.userId))}
          >
            Remove {person.fullName}
          </Button>
        </div>
      ))}
      {rows.map((person) => (
        <div key={person.userId}>
          {person.employeeCode} — {person.fullName}{' '}
          <Button
            type="button"
            variant="outline"
            disabled={
              selected.some((item) => item.userId === person.userId) ||
              (!facilitators && selected.length >= 100)
            }
            onClick={() => add(person)}
          >
            Select {person.fullName}
          </Button>
        </div>
      ))}
      {!load.loading && rows.length === 0 && <p>No eligible people match this search.</p>}
      <TrainingPagination
        offset={offset}
        count={rows.length}
        loading={load.loading}
        onChange={setOffset}
      />
    </fieldset>
  );
};
