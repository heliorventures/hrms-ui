import { useCallback, useEffect, useLayoutEffect, useState } from 'react';

import TASKS from '../../../api/documents/probationReviewTasks.graphql?raw';
import PageHeader from '../../../components/common/PageHeader';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import { ProbationWorkflow } from '../employee-profile/components/ProbationWorkflow';

type Task = {
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  employeeRevision: number;
  state: string;
  eligibleFrom: string | null;
};
type Page = { tasks: Task[]; nextCursor: string | null };

const ProbationReviewPage = () => {
  const client = useGraphClient('client');
  const scope = useAsyncScope(client);
  const [page, setPage] = useState<Page>({ tasks: [], nextCursor: null });
  const [selected, setSelected] = useState<Task | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useLayoutEffect(() => {
    setPage({ tasks: [], nextCursor: null });
    setSelected(null);
    setError('');
    setBusy(false);
  }, [scope]);
  const load = useCallback(
    async (after: string | null = null) => {
      const request = scope.begin();
      if (!request) return;
      setBusy(true);
      setError('');
      try {
        const result = await client.request<{ probationReviewTasks: Page }>(TASKS, { after });
        if (request.isCurrent()) setPage(result.probationReviewTasks);
      } catch (e: unknown) {
        if (request.isCurrent()) setError(graphQlUserMessage(e));
      } finally {
        if (request.isCurrent()) setBusy(false);
        request.release();
      }
    },
    [client, scope]
  );
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Probation reviews"
        description="Review confirmation tasks assigned within your current authority."
      />
      <p>
        Open a NOT STARTED task and start its confirmation case after the company probation policy
        is configured. This routes the required HOD and HR tasks.
      </p>
      {error ? <p role="alert">{error}</p> : null}
      <button type="button" disabled={busy} onClick={() => void load()}>
        Refresh tasks
      </button>
      {!busy && page.tasks.length === 0 ? <p>No confirmation tasks on this page.</p> : null}
      <ul>
        {page.tasks.map((task) => (
          <li key={task.employeeId}>
            <button type="button" onClick={() => setSelected(task)}>
              {task.employeeName} ({task.employeeCode}) — {task.state.replace(/_/g, ' ')}
            </button>
            {task.eligibleFrom ? <span> Eligible from {task.eligibleFrom}</span> : null}
          </li>
        ))}
      </ul>
      {page.nextCursor ? (
        <button type="button" disabled={busy} onClick={() => void load(page.nextCursor)}>
          Next tasks
        </button>
      ) : null}
      {selected ? (
        <section aria-label={`Confirmation for ${selected.employeeName}`}>
          <h2>{selected.employeeName}</h2>
          <ProbationWorkflow
            key={selected.employeeId}
            client={client}
            employeeId={selected.employeeId}
            employeeRevision={selected.employeeRevision}
          />
        </section>
      ) : null}
    </div>
  );
};
export default ProbationReviewPage;
