import type { GraphQLClient } from 'graphql-request';
import { useCallback, useEffect, useState } from 'react';

import { PayrollReviewCyclesDocument } from '../../../api/graphql/graphql';
import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import PageHeader from '../../../components/common/PageHeader';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import { usePayrollDraftActions } from '../hooks/usePayrollDraftActions';
import { usePayrollReviewPermissions } from '../hooks/usePayrollReviewPermissions';

import { PayrollLiabilityPolicy } from './PayrollLiabilityPolicy';
import { PayrollReviewPolicy } from './PayrollReviewPolicy';
import { PayrollStoredDraftPanel } from './PayrollStoredDraftPanel';

interface ReviewCycle {
  id: string;
  name: string;
  month: number;
  year: number;
  status: string;
  revision: number | null;
  reviewStatus: string;
}

export const PayrollReviewWorkspace = ({
  client,
  ownerKey,
}: {
  client: GraphQLClient;
  ownerKey: string;
}) => {
  const permissions = usePayrollReviewPermissions();
  const canReadRuns = permissions.readRuns;
  const [cycles, setCycles] = useState<ReviewCycle[]>([]);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (!canReadRuns) return;
    const result = await client.request<{ payrollReviewCycles: ReviewCycle[] }>(
      PayrollReviewCyclesDocument
    );
    setCycles(result.payrollReviewCycles);
  }, [client, canReadRuns]);
  useEffect(() => {
    let active = true;
    if (!canReadRuns)
      return () => {
        active = false;
      };
    client.request<{ payrollReviewCycles: ReviewCycle[] }>(PayrollReviewCyclesDocument).then(
      (result) => {
        if (active) setCycles(result.payrollReviewCycles);
      },
      (cause: unknown) => {
        if (active) setError(graphQlUserMessage(cause));
      }
    );
    return () => {
      active = false;
    };
  }, [client, ownerKey, canReadRuns]);
  const actions = usePayrollDraftActions(client, canReadRuns, ownerKey, load);
  return (
    <div className="space-y-3">
      <PageHeader
        title="Payroll review"
        description="Review the stored salary muster, approve its exact revision and generate approved payslips."
      />
      <PayrollReviewPolicy client={client} />
      <PayrollLiabilityPolicy client={client} canConfigure={permissions.configure} />
      {(error ?? actions.runError) && <p role="alert">{error ?? actions.runError}</p>}
      {actions.runOk && <p role="status">{actions.runOk}</p>}
      {canReadRuns && (
        <Card title="Latest payroll cycles">
          <ul className="space-y-2">
            {cycles.map((cycle) => (
              <li key={cycle.id} className="flex flex-wrap items-center gap-3">
                <span>
                  {cycle.name} · {cycle.month}/{cycle.year} · {cycle.reviewStatus} · revision{' '}
                  {cycle.revision ?? 'uncalculated'}
                </span>
                <Button
                  variant="outline"
                  disabled={Boolean(actions.runBusy)}
                  onClick={() => void actions.openDraft(cycle.id)}
                >
                  Open stored muster
                </Button>
                {permissions.prepare && cycle.status === 'DRAFT' && (
                  <Button
                    disabled={Boolean(actions.runBusy)}
                    onClick={() => void actions.runPayroll(cycle.id)}
                  >
                    Calculate draft
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
      <PayrollStoredDraftPanel actions={actions} permissions={permissions} client={client} />
    </div>
  );
};
