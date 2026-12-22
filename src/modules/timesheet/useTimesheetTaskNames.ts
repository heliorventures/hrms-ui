import { useEffect, useMemo, useState } from 'react';

import { TimesheetTaskCatalogueDocument } from '../../api/graphql/graphql';
import { useGraphClient } from '../../hooks/useGraphClient';

import type { TimesheetTaskNames } from './timesheetTaskNames';

type Entry = { projectCode?: string | null };
export function useTimesheetTaskNames(entries: Entry[]) {
  const client = useGraphClient('client');
  const projectKey = useMemo(
    () =>
      JSON.stringify(
        [
          ...new Set(
            entries
              .map((entry) => entry.projectCode?.trim())
              .filter((code): code is string => Boolean(code))
          ),
        ].sort()
      ),
    [entries]
  );
  const [names, setNames] = useState<TimesheetTaskNames>({});
  useEffect(() => {
    let active = true;
    const projects = JSON.parse(projectKey) as string[];
    void Promise.all(
      projects.map(async (projectCode) => {
        const namesForProject = new Map<string, string>();
        try {
          for (let offset = 0; ; offset += 100) {
            const result = await client.request(TimesheetTaskCatalogueDocument, {
              projectCode,
              offset,
              limit: 100,
            });
            result.timesheetTaskCatalogue.forEach((task) => {
              namesForProject.set(task.code, task.name);
            });
            if (result.timesheetTaskCatalogue.length < 100) break;
          }
        } catch {
          /* Historical codes remain available as a fallback. */
        }
        return [projectCode, Object.fromEntries(namesForProject)] as const;
      })
    ).then((pairs) => {
      if (active) setNames(Object.fromEntries(pairs));
    });
    return () => {
      active = false;
    };
  }, [client, projectKey]);
  return names;
}
