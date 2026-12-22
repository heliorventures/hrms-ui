import { formatDayQuantity } from '../../../utils/dayQuantity';

import type { Preview } from './leaveAccrualReviewTypes';

const AccrualBalance = ({ preview }: { preview: Preview }) =>
  preview.balance ? (
    <p>
      Existing balance: entitled {formatDayQuantity(preview.balance.entitled)}, used{' '}
      {formatDayQuantity(preview.balance.used)}, pending{' '}
      {formatDayQuantity(preview.balance.pending)}, carried{' '}
      {formatDayQuantity(preview.balance.carried)}, available{' '}
      {formatDayQuantity(preview.balance.available)} days.
    </p>
  ) : (
    <p>No existing balance. Leave the cutoff blank to create a reviewed zero opening balance.</p>
  );

const AccrualCarry = ({ preview }: { preview: Preview }) =>
  preview.carry?.enabled ? (
    <p>
      Previous year available: {formatDayQuantity(preview.carry.priorAvailable)}; carry cap:{' '}
      {preview.carry.cap ?? 'none'}; potential carry: {formatDayQuantity(preview.carry.potential)}{' '}
      days. Prior-year policy and periods must also pass review.
    </p>
  ) : null;

const AccrualLedger = ({ preview }: { preview: Preview }) => {
  if (!preview.enrolledMode) return null;
  return (
    <div>
      <p>Existing ledger, {preview.enrolledMode}. Proposed adjustments by period:</p>
      <ul>
        {preview.corrections.map((row) => (
          <li key={row.period}>
            {row.period}: {formatDayQuantity(row.credited)} to {formatDayQuantity(row.target)} days
            ({formatDayQuantity(row.delta)});{' '}
            {row.source === 'BASELINE' ? 'reviewed opening preserved' : 'posted credit'}
          </li>
        ))}
      </ul>
      {preview.enrolledMode !== preview.mode &&
      preview.corrections.some((row) => row.source === 'BASELINE') ? (
        <p>Annual/monthly changes with imported opening periods require separate reconciliation.</p>
      ) : null}
    </div>
  );
};

const LeaveAccrualReviewDetails = ({ preview }: { preview: Preview }) => (
  <div className="space-y-2">
    <p>
      Probation: {preview.classification}; confirmation: {preview.confirmationDate ?? 'none'} (
      {preview.provenance}).
    </p>
    {preview.review?.status === 'REVIEW' ? (
      <p>
        Latest accrual review: {preview.review.reason} ({preview.review.observedAt}).
      </p>
    ) : null}
    <p>
      Policy: {preview.mode}, {preview.rate.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')} days
      per period. Theoretical earned: {formatDayQuantity(preview.theoreticalEarned)}; recorded
      periods: {formatDayQuantity(preview.trackedPeriods)}; theoretical difference:{' '}
      {formatDayQuantity(preview.theoreticalDifference)} days.
    </p>
    <AccrualBalance preview={preview} />
    {preview.priorHistory ? (
      <p>Prior import or accrual history exists; review its source records before proceeding.</p>
    ) : null}
    <AccrualCarry preview={preview} />
    <AccrualLedger preview={preview} />
    <details>
      <summary>Source calculation and historical day evidence</summary>
      <p>
        Exact legacy values and formula rates are retained for review. They are not new spendable
        credits.
      </p>
      <pre>
        {JSON.stringify(
          {
            rate: preview.rate,
            balance: preview.balance,
            periods: preview.corrections,
            priorCarry: preview.carry,
          },
          null,
          2
        )}
      </pre>
    </details>
  </div>
);

export default LeaveAccrualReviewDetails;
