import type { GraphQLClient } from 'graphql-request';
import { useEffect, useState } from 'react';

import {
  PayrollReviewPolicyDocument,
  SavePayrollReviewPolicyDocument,
} from '../../../api/graphql/graphql';
import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import { usePayrollReviewPermissions } from '../hooks/usePayrollReviewPermissions';

interface ReviewPolicy {
  revision: number;
  allow_single_operator: boolean;
  reason: string;
}

export const PayrollReviewPolicy = ({ client }: { client: GraphQLClient }) => {
  const { configure } = usePayrollReviewPermissions();
  const [policy, setPolicy] = useState<ReviewPolicy | null>(null);
  const [allow, setAllow] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (configure)
      client.request<{ payrollReviewPolicy: ReviewPolicy }>(PayrollReviewPolicyDocument).then(
        (result) => {
          if (active) {
            setPolicy(result.payrollReviewPolicy);
            setAllow(result.payrollReviewPolicy.allow_single_operator);
          }
        },
        (cause: unknown) => {
          if (active) setError(graphQlUserMessage(cause));
        }
      );
    return () => {
      active = false;
    };
  }, [client, configure]);
  const save = async () => {
    if (!configure || !policy || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await client.request<{ savePayrollReviewPolicy: ReviewPolicy }>(
        SavePayrollReviewPolicyDocument,
        { allowSingleOperator: allow, expectedRevision: policy.revision, reason }
      );
      setPolicy(result.savePayrollReviewPolicy);
      setReason('');
    } catch (cause) {
      setError(graphQlUserMessage(cause));
    } finally {
      setBusy(false);
    }
  };
  if (!configure) return null;
  return (
    <Card title="Payroll approval policy">
      <div className="space-y-3 text-sm">
        <p>
          Policy revision {policy?.revision ?? '…'}. The default requires a different authorized
          approver from both preparer and submitter. Changing policy requires submitted or approved
          runs to be rejected and reviewed again.
        </p>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={allow}
            disabled={busy || !policy}
            onChange={(event) => setAllow(event.target.checked)}
          />
          Allow audited single-operator approval
        </label>
        <label className="block">
          Policy change reason
          <textarea
            className="mt-1 block w-full rounded border p-2"
            value={reason}
            disabled={busy}
            maxLength={2000}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <Button disabled={busy || !policy || reason.trim().length < 5} onClick={() => void save()}>
          Publish approval policy
        </Button>
      </div>
    </Card>
  );
};
