import Button from '../../../components/common/Button';

import type { Preview } from './leaveAccrualReviewTypes';
import type { LeaveAccrualReviewModel } from './useLeaveAccrualReview';

interface ReviewFormProps {
  model: LeaveAccrualReviewModel;
  preview: Preview;
}

const LeaveAccrualCorrectionAction = ({ model, preview }: ReviewFormProps) => {
  const { busy, matchesSelection, reason, acknowledged, reconcile } = model;
  return (
    <Button
      type="button"
      disabled={
        busy ||
        !matchesSelection ||
        !preview.balance ||
        !preview.correctionEligible ||
        (preview.enrolledMode !== preview.mode &&
          preview.corrections.some((row) => row.source === 'BASELINE')) ||
        !reason.trim() ||
        !acknowledged
      }
      onClick={() => void reconcile()}
    >
      Apply reviewed ledger corrections
    </Button>
  );
};

const LeaveAccrualOpeningAction = ({ model, preview }: ReviewFormProps) => {
  const { busy, matchesSelection, reason, acknowledged, priorCarry, through, enroll } = model;
  return (
    <Button
      type="button"
      disabled={
        busy ||
        !matchesSelection ||
        !priorCarry.trim() ||
        (!preview.balance && (Boolean(through) || preview.priorHistory)) ||
        !reason.trim() ||
        !acknowledged
      }
      onClick={() => void enroll()}
    >
      Record reviewed opening baseline
    </Button>
  );
};

const LeaveAccrualReviewActions = ({ model, preview }: ReviewFormProps) =>
  preview.enrolledMode ? (
    <LeaveAccrualCorrectionAction model={model} preview={preview} />
  ) : (
    <LeaveAccrualOpeningAction model={model} preview={preview} />
  );

const LeaveAccrualReviewForm = ({ model, preview }: ReviewFormProps) => {
  const {
    through,
    setThrough,
    setAcknowledged,
    priorCarry,
    setPriorCarry,
    reason,
    setReason,
    acknowledged,
  } = model;
  return (
    <div className="space-y-2">
      {!preview.enrolledMode && (
        <label className="block">
          Periods already included through (leave blank if none){' '}
          <input
            type="date"
            value={through}
            onChange={(event) => {
              setThrough(event.target.value);
              setAcknowledged(false);
            }}
          />
        </label>
      )}
      {!preview.enrolledMode ? (
        <label className="block">
          Existing carried days already attributed to the previous year (enter 0 if none){' '}
          <input
            type="number"
            min="0"
            step="0.0001"
            value={priorCarry}
            onChange={(event) => {
              setPriorCarry(event.target.value);
              setAcknowledged(false);
            }}
          />
        </label>
      ) : null}
      <label className="block">
        Review reason{' '}
        <input maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <label className="block">
        <input
          type="checkbox"
          checked={acknowledged}
          onChange={(event) => setAcknowledged(event.target.checked)}
        />{' '}
        I reviewed the existing balance and the periods already included.
      </label>
      <LeaveAccrualReviewActions model={model} preview={preview} />
    </div>
  );
};

export default LeaveAccrualReviewForm;
