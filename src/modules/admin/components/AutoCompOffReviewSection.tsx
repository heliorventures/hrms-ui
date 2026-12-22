import { useState } from 'react';

import closeReviewDocument from '../../../api/documents/closeAutomaticCompOffReview.graphql?raw';
import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import { formatDayQuantity } from '../../../utils/dayQuantity';
import {
  AutoCompOffReviewDocument,
  DecideAutomaticCompOffEarningDocument,
  RetainReviewedCompOffCreditDocument,
} from '../../leave/compOffDocuments';
import { useCompOffResource } from '../../leave/hooks/useCompOffResource';

type Review = {
  id: string;
  version: number;
  hasCredit: boolean;
  canClose?: boolean;
  status?: string;
  pendingUnits?: string;
  employeeName: string;
  employeeCode: string;
  workedDate: string;
  detail: string | null;
  snapshot: unknown;
};

const CloseReview = ({
  row,
  busy,
  reason,
  setReason,
  close,
}: {
  row: Review;
  busy: boolean;
  reason: string;
  setReason: (value: string) => void;
  close: (reason: string) => Promise<boolean>;
}) => (
  <div className="mt-2 space-y-2">
    <p>
      Close this review without awarding credit. Any entitlement requires a separate adjustment.
    </p>
    <label className="block">
      Reason for closing review for {row.employeeName}
      <textarea
        aria-label={`Reason for closing review for ${row.employeeName}`}
        className="block w-full border border-line p-2"
        maxLength={2000}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
    </label>
    <Button size="sm" disabled={busy || !reason.trim()} onClick={() => void close(reason.trim())}>
      Close review without credit
    </Button>
  </div>
);

const EarningActions = ({
  row,
  busy,
  reason,
  setReason,
  retain,
  decide,
}: {
  row: Review;
  busy: boolean;
  reason: string;
  setReason: (value: string) => void;
  retain: (reason: string) => Promise<boolean>;
  decide: (approve: boolean, reason: string) => Promise<boolean>;
}) => {
  const decisionName = row.hasCredit ? 'retaining credit' : 'earning decision';
  const disabled = busy || !reason.trim();
  return (
    <div className="mt-2 space-y-2">
      {row.hasCredit ? (
        <p>
          After reviewing the evidence, you can retain the existing credit. A later evidence change
          will require another review.
        </p>
      ) : (
        <p>
          Pending credit (days): {formatDayQuantity(row.pendingUnits)}. This credit cannot be used
          before approval. Approval rechecks current attendance and policy evidence.
        </p>
      )}
      <label className="block">
        Reason for {decisionName} for {row.employeeName}
        <textarea
          aria-label={`Reason for ${decisionName} for ${row.employeeName}`}
          className="block w-full border border-line p-2"
          maxLength={2000}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </label>
      {row.hasCredit ? (
        <Button size="sm" disabled={disabled} onClick={() => void retain(reason.trim())}>
          Retain reviewed credit
        </Button>
      ) : (
        <div className="flex gap-2">
          <Button size="sm" disabled={disabled} onClick={() => void decide(true, reason.trim())}>
            Approve earning
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={disabled}
            onClick={() => void decide(false, reason.trim())}
          >
            Reject earning
          </Button>
        </div>
      )}
    </div>
  );
};

export const ReviewRow = ({
  row,
  busy,
  retain,
  decide,
  close,
}: {
  row: Review;
  busy: boolean;
  retain: (reason: string) => Promise<boolean>;
  decide: (approve: boolean, reason: string) => Promise<boolean>;
  close: (reason: string) => Promise<boolean>;
}) => {
  const [reason, setReason] = useState('');
  const canClose = row.status === 'HR_REVIEW' && row.canClose === true;
  return (
    <article className="border-b border-line py-3 text-sm">
      <p className="font-medium">
        {row.employeeName} ({row.employeeCode}) · {row.workedDate}
      </p>
      <p>{row.detail ?? 'Review required'}</p>
      <details>
        <summary>Attendance and policy evidence</summary>
        <pre className="overflow-auto whitespace-pre-wrap">
          {JSON.stringify(row.snapshot, null, 2)}
        </pre>
      </details>
      {(row.hasCredit || row.status === 'PENDING_APPROVAL') && (
        <EarningActions
          row={row}
          busy={busy}
          reason={reason}
          setReason={setReason}
          retain={retain}
          decide={decide}
        />
      )}
      {canClose ? (
        <CloseReview row={row} busy={busy} reason={reason} setReason={setReason} close={close} />
      ) : null}
    </article>
  );
};

const AutoCompOffReviewSection = () => {
  const [offset, setOffset] = useState(0);
  const board = useCompOffResource<{ compOffAutoReviews: Review[] }>(AutoCompOffReviewDocument, {
    offset,
  });
  const rows = board.data?.compOffAutoReviews ?? [];
  return (
    <Card title="Automatic comp-off requiring HR review">
      {board.loading && <p role="status">Loading reviews…</p>}
      {board.error && (
        <p role="alert">
          {board.error}{' '}
          <Button size="sm" onClick={board.reload}>
            Retry
          </Button>
        </p>
      )}
      {!board.loading && !board.error && rows.length === 0 && (
        <p>No automatic comp-off requires review.</p>
      )}
      {rows.map((row) => (
        <ReviewRow
          key={`${row.id}:${row.version}`}
          row={row}
          busy={board.busy}
          decide={(approve, reason) =>
            board.mutate(DecideAutomaticCompOffEarningDocument, {
              sourceId: row.id,
              expectedVersion: row.version,
              expectedSnapshot: row.snapshot,
              approve,
              reason,
            })
          }
          retain={(reason) =>
            board.mutate(RetainReviewedCompOffCreditDocument, {
              sourceId: row.id,
              expectedVersion: row.version,
              expectedSnapshot: row.snapshot,
              reason,
            })
          }
          close={(reason) =>
            board.mutate(closeReviewDocument, {
              sourceId: row.id,
              expectedVersion: row.version,
              expectedSnapshot: row.snapshot,
              reason,
            })
          }
        />
      ))}
      <div className="mt-3 flex gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={offset === 0 || board.loading}
          onClick={() => setOffset(Math.max(0, offset - 50))}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={rows.length < 50 || board.loading}
          onClick={() => setOffset(offset + 50)}
        >
          Next
        </Button>
      </div>
    </Card>
  );
};

export default AutoCompOffReviewSection;
