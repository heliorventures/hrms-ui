import { useState } from 'react';

import Button from '../../../components/common/Button';
import type { PayrollDraft, PayrollReviewPermissions } from '../taxProjectionTypes';

interface Props {
  draft: PayrollDraft;
  busy: boolean;
  ready: boolean;
  employees: string[];
  permissions?: PayrollReviewPermissions;
  onReview?: (action: 'SUBMIT' | 'APPROVE' | 'REJECT', reason: string, employees: string[]) => void;
  onFinalize: (employees: string[]) => void;
  onRecalculate: () => void;
  onDownload?: () => void;
}

interface ActionProps extends Props {
  status: string;
  editable: boolean;
  actionable: boolean;
  reason: string;
}

const DraftActions = ({
  busy,
  editable,
  permissions,
  onRecalculate,
  actionable,
  ready,
  onReview,
  reason,
  employees,
}: ActionProps) => (
  <>
    <Button
      variant="outline"
      disabled={busy || !editable || !permissions?.prepare}
      onClick={onRecalculate}
    >
      Recalculate
    </Button>
    {permissions?.submit && editable && (
      <Button
        disabled={!actionable || !ready}
        onClick={() => onReview?.('SUBMIT', reason, employees)}
      >
        Submit for approval
      </Button>
    )}
  </>
);

const DecisionActions = ({
  permissions,
  status,
  actionable,
  ready,
  onReview,
  reason,
  employees,
}: ActionProps) => (
  <>
    {permissions?.approve && status === 'SUBMITTED' && (
      <Button
        disabled={!actionable || !ready}
        onClick={() => onReview?.('APPROVE', reason, employees)}
      >
        Approve and lock revision
      </Button>
    )}
    {permissions?.approve && ['SUBMITTED', 'APPROVED_LOCKED'].includes(status) && (
      <Button
        variant="outline"
        disabled={!actionable}
        onClick={() => onReview?.('REJECT', reason, employees)}
      >
        Reject for correction
      </Button>
    )}
  </>
);

const ExportAction = ({ permissions, onDownload, busy }: Props) =>
  permissions?.export && onDownload ? (
    <Button variant="outline" disabled={busy} onClick={onDownload}>
      Download complete muster
    </Button>
  ) : null;
const GenerateAction = ({
  busy,
  ready,
  status,
  permissions,
  onFinalize,
  employees,
}: ActionProps) => (
  <Button
    disabled={busy || !ready || status !== 'APPROVED_LOCKED' || !permissions?.generate}
    onClick={() => onFinalize(employees)}
  >
    Generate payslips
  </Button>
);

export const PayrollReviewControls = (props: Props) => {
  const [reason, setReason] = useState('');
  const { draft, busy, onReview } = props;
  const status = draft.review?.status ?? 'DRAFT';
  const editable = status === 'DRAFT' || status === 'REJECTED';
  const actionable = !busy && reason.trim().length >= 5;
  const actions = { ...props, status, editable, actionable, reason };
  return (
    <div className="space-y-3">
      <p role="status">
        Review status: {status.split('_').join(' ')} · revision {draft.revision}
      </p>
      <p className="text-sm text-slate-600">
        Correct monthly inputs or payroll settings, then recalculate. Submission and approval do not
        issue payslips. Generation uses this exact approved revision.
      </p>
      {onReview && (
        <label className="block text-sm">
          Review reason
          <textarea
            className="mt-1 block w-full rounded border p-2"
            value={reason}
            disabled={busy}
            maxLength={2000}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
      )}
      <div className="flex flex-wrap gap-3">
        <DraftActions {...actions} />
        <ExportAction {...props} />
        <DecisionActions {...actions} />
        <GenerateAction {...actions} />
      </div>
    </div>
  );
};
