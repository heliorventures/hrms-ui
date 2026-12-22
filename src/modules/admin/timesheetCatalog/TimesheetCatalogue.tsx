import Card from '../../../components/common/Card';
import Select from '../../../components/common/Select';

import { TimesheetCatalogueForm, TimesheetCatalogueRows } from './TimesheetCatalogueContent';
import { useTimesheetCatalogue } from './useTimesheetCatalogue';

const TimesheetCatalogue = ({
  kind,
  canManage,
}: {
  kind: 'projects' | 'tasks';
  canManage: boolean;
}) => {
  const model = useTimesheetCatalogue({ kind, canManage });
  const { project, setProject, projects, busy, error } = model;
  return (
    <Card title={kind === 'projects' ? 'Company Projects' : 'Task Types Per Project'}>
      <div
        className="space-y-4"
        data-tour-anchor={
          kind === 'projects'
            ? 'timesheet-settings.project-catalog'
            : 'timesheet-settings.task-catalog'
        }
      >
        {kind === 'tasks' && (
          <Select
            label="Project"
            value={project}
            onChange={(event) => setProject(event.target.value)}
            options={[
              { value: '', label: 'Choose Project' },
              ...projects.map((item) => ({ value: item.code, label: item.name })),
            ]}
            fullWidth
            disabled={busy}
          />
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <TimesheetCatalogueRows model={model} kind={kind} canManage={canManage} />
        {canManage && <TimesheetCatalogueForm model={model} kind={kind} />}
      </div>
    </Card>
  );
};

export default TimesheetCatalogue;
