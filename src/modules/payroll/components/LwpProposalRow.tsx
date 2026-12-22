import { useState } from 'react';

import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';
import { formatInr } from '../payrollFormatters';

export type LwpProposal = {
  id: string;
  reason: string;
  created_at?: string;
  source_version?: string;
  assessment: { net_signed_minor?: number };
  state?: string;
  resolution?: { reason: string; superseding_proposal_id?: string | null } | null;
};

type Props = {
  proposal: LwpProposal;
  canReview: boolean;
  busy: boolean;
  approve: () => void;
  reject: (reason: string) => void;
};

export const LwpProposalRow = ({ proposal, canReview, busy, approve, reject }: Props) => {
  const [reason, setReason] = useState('');
  const state = proposal.state ?? 'PENDING';
  return (
    <tr>
      <td>{proposal.created_at?.slice(0, 10) ?? ''}</td>
      <td>
        {proposal.reason}
        {proposal.resolution && <p>{proposal.resolution.reason}</p>}
        {proposal.resolution?.superseding_proposal_id && (
          <p>Replacement proposal: {proposal.resolution.superseding_proposal_id}</p>
        )}
      </td>
      <td>{formatInr((proposal.assessment.net_signed_minor ?? 0) / 100)}</td>
      <td>{state.replace(/_/g, ' ')}</td>
      <td>
        {canReview && state === 'PENDING' && (
          <>
            <Button disabled={busy} onClick={approve}>
              Approve stored correction
            </Button>
            <Input
              label="Rejection reason"
              value={reason}
              maxLength={2000}
              disabled={busy}
              onChange={(event) => setReason(event.target.value)}
            />
            <Button
              disabled={busy || reason.trim().length < 5}
              onClick={() => reject(reason.trim())}
            >
              Reject stored correction
            </Button>
          </>
        )}
      </td>
    </tr>
  );
};
