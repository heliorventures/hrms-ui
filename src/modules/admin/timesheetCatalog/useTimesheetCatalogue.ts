import type { GraphQLClient } from 'graphql-request';
import { useCallback, useEffect, useState, type FormEvent } from 'react';

import {
  CreateTimesheetProjectDocument,
  RenameTimesheetProjectDocument,
  SaveTimesheetTaskDocument,
  TimesheetProjectCatalogueDocument,
  TimesheetTaskCatalogueDocument,
} from '../../../api/graphql/graphql';
import { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

type Item = { code: string; name: string };
const PAGE_SIZE = 100;
export const VISIBLE_PAGE_SIZE = 20;

const fetchProjects = async (client: GraphQLClient) => {
  const all: Item[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const result = await client.request(TimesheetProjectCatalogueDocument, {
      offset,
      limit: PAGE_SIZE,
    });
    const rows = result.timesheetProjectCatalogue;
    all.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }
  return all;
};

const fetchTasks = async (client: GraphQLClient, projectCode: string) => {
  const all: Item[] = [];
  if (projectCode) {
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const result = await client.request(TimesheetTaskCatalogueDocument, {
        projectCode,
        offset,
        limit: PAGE_SIZE,
      });
      const rows = result.timesheetTaskCatalogue;
      all.push(...rows);
      if (rows.length < PAGE_SIZE) break;
    }
  }
  return all;
};

export const useTimesheetCatalogue = ({
  kind,
  canManage,
}: {
  kind: 'projects' | 'tasks';
  canManage: boolean;
}) => {
  const client = useGraphClient('client');
  const [projects, setProjects] = useState<Item[]>([]);
  const [tasks, setTasks] = useState<Item[]>([]);
  const [project, setProject] = useState('');
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const loadProjects = useCallback(async () => {
    const all = await fetchProjects(client);
    setProjects(all);
    setProject((current) =>
      all.some((item) => item.code === current) ? current : (all[0]?.code ?? '')
    );
  }, [client]);
  const loadTasks = useCallback((projectCode: string) => fetchTasks(client, projectCode), [client]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    loadProjects()
      .catch((err: unknown) => {
        if (active) setError(graphQlUserMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadProjects]);
  useEffect(() => {
    if (kind !== 'tasks') return;
    let active = true;
    setLoading(true);
    setTasks([]);
    setPage(0);
    setEditing(null);
    setName('');
    loadTasks(project)
      .then((rows) => {
        if (active) setTasks(rows);
      })
      .catch((err: unknown) => {
        if (active) setError(graphQlUserMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [kind, project, loadTasks]);
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!canManage || !name.trim() || (kind === 'tasks' && !project)) return;
    setBusy(true);
    setError('');
    try {
      if (kind === 'projects') {
        if (editing)
          await client.request(RenameTimesheetProjectDocument, {
            code: editing,
            name: name.trim(),
          });
        else await client.request(CreateTimesheetProjectDocument, { name: name.trim() });
        await loadProjects();
      } else {
        await client.request(SaveTimesheetTaskDocument, {
          projectCode: project,
          code: editing,
          name: name.trim(),
        });
        setTasks(await loadTasks(project));
      }
      setName('');
      setEditing(null);
    } catch (err) {
      setError(graphQlUserMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const rows = kind === 'projects' ? projects : tasks;
  const pageCount = Math.max(1, Math.ceil(rows.length / VISIBLE_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  return {
    projects,
    project,
    setProject,
    name,
    setName,
    editing,
    setEditing,
    setPage,
    busy,
    loading,
    error,
    save,
    rows,
    pageCount,
    currentPage,
  };
};

export type TimesheetCatalogueModel = ReturnType<typeof useTimesheetCatalogue>;
