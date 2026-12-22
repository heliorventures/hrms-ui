import type { GraphQLClient } from 'graphql-request';
import { useEffect, useState } from 'react';

import PREVIEW from '../../../../api/documents/legacyProbationPreview.graphql?raw';
import REVIEW from '../../../../api/documents/reviewLegacyProbation.graphql?raw';
import Button from '../../../../components/common/Button';
import { useAuth } from '../../../../contexts/AuthContext';
import { graphQlUserMessage } from '../../../../utils/graphqlUserMessage';

type Preview = {
  status: string;
  classification: string;
  joiningDate: string;
  confirmationDate: string | null;
  provenance: string;
  revision: number;
  eligible: boolean;
};
export const LegacyProbationReview = ({
  client,
  employeeId,
}: {
  client: GraphQLClient;
  employeeId: string;
}) => {
  const { can } = useAuth();
  const allowed = can('employee:probation_waive');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!allowed) return;
    let active = true;
    setPreview(null);
    setError('');
    void client
      .request<{ legacyProbationPreview: Preview }>(PREVIEW, { employeeId })
      .then((result) => {
        if (active) setPreview(result.legacyProbationPreview);
      })
      .catch((err: unknown) => {
        if (active) setError(graphQlUserMessage(err));
      });
    return () => {
      active = false;
    };
  }, [allowed, client, employeeId]);
  async function review() {
    if (!preview) return;
    setSaving(true);
    setError('');
    try {
      await client.request(REVIEW, {
        input: { employeeId, expectedRevision: preview.revision, reason: reason.trim() },
      });
      const result = await client.request<{ legacyProbationPreview: Preview }>(PREVIEW, {
        employeeId,
      });
      setPreview(result.legacyProbationPreview);
      setReason('');
    } catch (err) {
      setError(graphQlUserMessage(err));
    } finally {
      setSaving(false);
    }
  }
  if (!allowed) return null;
  return (
    <section aria-label="Legacy probation review" className="space-y-2">
      <h4>Legacy probation review</h4>
      {error ? <p role="alert">{error}</p> : null}
      {preview ? (
        <>
          <p>
            Status: {preview.status}; classification: {preview.classification}
          </p>
          <p>
            Joined: {preview.joiningDate}; recorded confirmation:{' '}
            {preview.confirmationDate ?? 'none'} ({preview.provenance})
          </p>
          <p>
            Leave accrual requires a reviewed opening for each legacy year and leave type. Review
            openings in Leave before release.
          </p>
          {can('leave:manage') ? (
            <a href="/admin/leave-settings?tab=balances">Open leave accrual review</a>
          ) : null}
          {preview.eligible ? (
            <>
              <label className="block">
                Legacy review reason{' '}
                <input value={reason} onChange={(event) => setReason(event.target.value)} />
              </label>
              <Button
                type="button"
                size="sm"
                disabled={saving || !reason.trim()}
                onClick={() => void review()}
              >
                Approve legacy exemption
              </Button>
            </>
          ) : null}
        </>
      ) : null}
    </section>
  );
};
