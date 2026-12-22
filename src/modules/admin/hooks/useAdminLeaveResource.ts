import { useCallback, useEffect, useState } from 'react';

import {
  AdminLeaveConsoleDocument,
  ProvisionLeaveBalancesPageDocument,
  type AdminLeaveConsoleQuery,
} from '../../../api/graphql/graphql';
import type { useDialogs } from '../../../contexts/DialogContext';
import type { useActionFeedback } from '../../../hooks/useActionFeedback';
import { useFeedbackState } from '../../../hooks/useFeedbackState';
import type { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import { provisionBalancesDialog } from '../leaveSettingsUtils';

type Dependencies = {
  client: ReturnType<typeof useGraphClient>;
  currentYear: number;
  confirm: ReturnType<typeof useDialogs>['confirm'];
  notifyAction: ReturnType<typeof useActionFeedback>;
};

export function useAdminLeaveResource({
  client,
  currentYear,
}: Pick<Dependencies, 'client' | 'currentYear'>) {
  const [data, setData] = useState<AdminLeaveConsoleQuery | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useFeedbackState<string | null>(null, 'error');
  const load = useCallback(async () => {
    return client.request<AdminLeaveConsoleQuery>(AdminLeaveConsoleDocument, {
      calendarYear: currentYear,
    });
  }, [client, currentYear]);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setData(await load());
      setError(null);
    } catch (err) {
      setError(graphQlUserMessage(err));
    } finally {
      setLoading(false);
    }
  }, [load, setError]);

  useEffect(() => {
    const request = { cancelled: false };
    void (async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await load();
        if (!request.cancelled) setData(result);
      } catch (err) {
        if (!request.cancelled) setError(graphQlUserMessage(err));
      } finally {
        if (!request.cancelled) setLoading(false);
      }
    })();
    return () => {
      request.cancelled = true;
    };
  }, [load, setError]);

  return { data, loading, error, setError, refresh };
}

export function useAdminLeaveProvisioning({
  client,
  currentYear,
  confirm,
  notifyAction,
  refresh,
  setError,
}: Dependencies & {
  refresh: () => Promise<void>;
  setError: (message: string | null) => void;
}) {
  const [provisionBusy, setProvisionBusy] = useState(false);
  const [provisionYear, setProvisionYear] = useState(currentYear);
  const runProvisionFromPolicies = async () => {
    const ok = await confirm(provisionBalancesDialog(provisionYear));
    if (!ok) return;
    try {
      setProvisionBusy(true);
      setError(null);
      let after: string | undefined;
      let updated = 0;
      const reviews: string[] = [];
      do {
        const result = await client.request(ProvisionLeaveBalancesPageDocument, {
          year: provisionYear,
          after,
        });
        const rows = result.provisionLeaveBalancesPage;
        updated += rows.reduce((sum, row) => sum + row.balancesUpdated, 0);
        reviews.push(
          ...rows.filter((row) => row.review).map((row) => `${row.employeeId}: ${row.review}`)
        );
        after = rows.length === 200 ? rows[rows.length - 1]?.employeeId : undefined;
      } while (after);
      notifyAction('updated', `Updated ${updated} employee / leave-type balance row(s).`);
      await refresh();
      if (reviews.length) setError(`Review needed before accrual: ${reviews.join('; ')}`);
    } catch (err) {
      setError(graphQlUserMessage(err));
    } finally {
      setProvisionBusy(false);
    }
  };

  return { provisionBusy, provisionYear, setProvisionYear, runProvisionFromPolicies };
}
