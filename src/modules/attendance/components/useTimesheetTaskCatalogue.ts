import { useEffect, useState } from 'react';

import { TimesheetTaskCatalogueDocument } from '../../../api/graphql/graphql';
import { useGraphClient } from '../../../hooks/useGraphClient';

type Task = { code: string; name: string };

export function useTimesheetTaskCatalogue(projectCode: string) {
  const client = useGraphClient('client');
  const project = projectCode.trim();
  const [catalogue, setCatalogue] = useState<{
    client: typeof client;
    project: string;
    tasks: Task[];
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!project) return;
    const loadTasks = async () => {
      const tasks: Task[] = [];
      try {
        for (let offset = 0; ; offset += 100) {
          const result = await client.request(TimesheetTaskCatalogueDocument, {
            projectCode: project,
            offset,
            limit: 100,
          });
          tasks.push(...result.timesheetTaskCatalogue);
          if (result.timesheetTaskCatalogue.length < 100) break;
        }
      } catch {
        tasks.length = 0;
      }
      if (!cancelled) setCatalogue({ client, project, tasks });
    };
    void loadTasks();
    return () => {
      cancelled = true;
    };
  }, [client, project]);

  const current = catalogue?.client === client && catalogue.project === project;
  return { tasks: current ? catalogue.tasks : [], loading: Boolean(project) && !current };
}
