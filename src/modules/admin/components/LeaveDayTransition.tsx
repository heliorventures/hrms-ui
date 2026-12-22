import type { GraphQLClient } from 'graphql-request';
import { useRef } from 'react';

import { ActivateHalfDayLeaveSummaryDocument } from '../../../api/graphql/graphql';
import Button from '../../../components/common/Button';
import { formatDayQuantity } from '../../../utils/dayQuantity';

import type { LeaveAccrualReviewModel } from './useLeaveAccrualReview';

const LeaveDayTransition = ({
  client,
  model,
}: {
  client: GraphQLClient;
  model: LeaveAccrualReviewModel;
}) => {
  const receipt = useRef<{ key: string; id: string } | null>(null);
  const { preview, reason, acknowledged, matchesSelection, busy } = model;
  const transition = preview?.quantityTransition;
  if (!preview || !transition || transition.status === 'NEW') return null;
  if (transition.status === 'ACTIVE') return <p>Whole and half-day summaries are active.</p>;
  if (transition.status === 'BLOCKED')
    return <p role="status">Day summary review required: {transition.reason}</p>;
  const activate = async () => {
    if (busy || !matchesSelection || !reason.trim() || !acknowledged) return;
    const key = JSON.stringify({
      employee: preview.employeeId,
      type: preview.leaveTypeId,
      year: preview.year,
      reason: reason.trim(),
      transition,
    });
    if (receipt.current?.key !== key) receipt.current = { key, id: crypto.randomUUID() };
    const requestId = receipt.current.id;
    await model.run(
      () =>
        client.request(ActivateHalfDayLeaveSummaryDocument, {
          employeeId: preview.employeeId,
          leaveTypeId: preview.leaveTypeId,
          year: preview.year,
          requestId,
          reason: reason.trim(),
          reviewed: transition,
        }),
      () => {
        model.invalidateSelection();
        model.setReason('');
        model.setMessage(
          'Reviewed half-day transition recorded. Historical transactions remain in the audit.'
        );
      },
      true
    );
  };
  return (
    <section aria-label="Whole and half-day transition">
      <p>
        Reviewed summary: entitled {formatDayQuantity(transition.after?.entitled)}, carried{' '}
        {formatDayQuantity(transition.after?.carried)}, available{' '}
        {formatDayQuantity(transition.after?.available)} days. Change:{' '}
        {formatDayQuantity(transition.delta)} days.
      </p>
      <p>
        Only unallocated opening credits can be reduced. Existing leave transactions and imported
        source evidence are preserved. Use the review reason and acknowledgement above.
      </p>
      <details>
        <summary>Historical day evidence</summary>
        <pre>{JSON.stringify(transition.before, null, 2)}</pre>
      </details>
      <Button
        type="button"
        disabled={busy || !matchesSelection || !reason.trim() || !acknowledged}
        onClick={() => void activate()}
      >
        Activate reviewed half-day summary
      </Button>
    </section>
  );
};

export default LeaveDayTransition;
