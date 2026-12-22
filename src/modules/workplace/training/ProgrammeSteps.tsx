import { useState } from 'react';

import type { TrainingAdministrationQuery, TrainingStepInput } from '../../../api/training/graphql';
import Button from '../../../components/common/Button';
import Checkbox from '../../../components/common/Checkbox';
import Select from '../../../components/common/Select';

type Tasks = TrainingAdministrationQuery['trainingContentTasks'];
export const ProgrammeSteps = ({
  tasks,
  steps,
  onChange,
}: {
  tasks: Tasks;
  steps: TrainingStepInput[];
  onChange: (steps: TrainingStepInput[]) => void;
}) => {
  const [selected, setSelected] = useState('');
  const label = (taskId: string) =>
    tasks.find((task) => task.id === taskId)?.title ?? 'Previously published material';
  const options = tasks.flatMap((task) =>
    task.versions.map((version) => ({
      value: JSON.stringify([task.id, version.version]),
      label: `${task.title} · ${version.version.slice(0, 12)}`,
    }))
  );
  const move = (index: number, direction: number) => {
    const next = [...steps];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    onChange(next);
  };
  return (
    <div className="space-y-2">
      <p>
        Only verified captioned media can be published.{' '}
        {tasks.filter((task) => task.versions.length === 0).length} tasks have no currently
        accessible published media. Publishing a programme does not grant business permissions.
      </p>
      <Select
        label="Verified task and content version"
        value={selected}
        onChange={(event) => setSelected(event.target.value)}
        options={[{ value: '', label: 'Choose material' }, ...options]}
      />
      <Button
        type="button"
        disabled={!selected || steps.length >= 50}
        onClick={() => {
          const [taskId, contentVersion] = JSON.parse(selected) as [string, string];
          if (
            !steps.some((step) => step.taskId === taskId && step.contentVersion === contentVersion)
          )
            onChange([...steps, { taskId, contentVersion, required: true }]);
          setSelected('');
        }}
      >
        Add ordered step
      </Button>
      {steps.map((step, index) => (
        <div
          key={`${step.taskId}-${step.contentVersion}`}
          className="flex flex-wrap items-center gap-2 rounded border border-line p-2"
        >
          <span>
            {index + 1}. {label(step.taskId)}
          </span>
          <Checkbox
            label={`Required: ${label(step.taskId)}`}
            checked={step.required}
            onChange={(event) =>
              onChange(
                steps.map((item, position) =>
                  position === index ? { ...item, required: event.target.checked } : item
                )
              )
            }
          />
          <Button
            type="button"
            variant="quiet"
            disabled={index === 0}
            onClick={() => move(index, -1)}
          >
            Move up
          </Button>
          <Button
            type="button"
            variant="quiet"
            disabled={index === steps.length - 1}
            onClick={() => move(index, 1)}
          >
            Move down
          </Button>
          <Button
            type="button"
            variant="quiet"
            onClick={() => onChange(steps.filter((_, position) => position !== index))}
          >
            Remove step
          </Button>
        </div>
      ))}
    </div>
  );
};
