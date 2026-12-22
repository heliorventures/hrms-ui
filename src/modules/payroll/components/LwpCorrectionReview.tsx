import type { GraphQLClient } from 'graphql-request';
import { useEffect, useRef, useState } from 'react';

import {
  ApproveLateLwpCorrectionDocument,
  LateLwpCorrectionProposalsDocument,
  RejectLateLwpCorrectionDocument,
} from '../../../api/graphql/graphql';
import Button from '../../../components/common/Button';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

import { LwpProposalRow, type LwpProposal } from './LwpProposalRow';

export type CorrectionCursor = { created_at: string; id: string };
type Page = { rows: LwpProposal[]; next_cursor: CorrectionCursor | null };
type Props = {
  client: GraphQLClient;
  employee: string;
  initial: Page;
  canReview: boolean;
  busy: boolean;
  run: (work: () => Promise<unknown>) => Promise<void>;
};

export const LwpCorrectionReview = ({ client, employee, initial, canReview, busy, run }: Props) => {
  const [page, setPage] = useState(initial);
  const [cursor, setCursor] = useState<CorrectionCursor | null>(null);
  const [history, setHistory] = useState<(CorrectionCursor | null)[]>([]);
  const [state, setState] = useState('PENDING');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const revision = useRef(0);
  useEffect(
    () => () => {
      ++revision.current;
    },
    []
  );

  const load = async (
    next: CorrectionCursor | null,
    previous: (CorrectionCursor | null)[],
    filter: string
  ) => {
    const request = ++revision.current;
    setLoading(true);
    setMessage('');
    try {
      const result = await client.request<{ lateLwpCorrectionProposals: Page }>(
        LateLwpCorrectionProposalsDocument,
        {
          employeeId: employee,
          afterCreatedAt: next?.created_at,
          afterId: next?.id,
          first: 200,
          state: filter,
        }
      );
      if (request !== revision.current) return;
      setPage(result.lateLwpCorrectionProposals);
      setCursor(next);
      setHistory(previous);
      setState(filter);
    } catch (cause) {
      if (request === revision.current) setMessage(graphQlUserMessage(cause));
    } finally {
      if (request === revision.current) setLoading(false);
    }
  };

  return (
    <section aria-label="Late LWP correction review">
      <h4>Stored corrections</h4>
      <label>
        Correction review status
        <select
          value={state}
          disabled={busy || loading}
          onChange={(event) => void load(null, [], event.target.value)}
        >
          <option value="PENDING">Pending review</option>
          <option value="ALL">All review history</option>
        </select>
      </label>
      {message && <p role="alert">{message}</p>}
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th>Created</th>
            <th>Reason</th>
            <th>Signed net</th>
            <th>Status</th>
            <th>Review</th>
          </tr>
        </thead>
        <tbody>
          {page.rows.map((proposal) => (
            <LwpProposalRow
              key={proposal.id}
              proposal={proposal}
              canReview={canReview}
              busy={busy || loading}
              approve={() =>
                void run(() =>
                  client.request(ApproveLateLwpCorrectionDocument, { proposalId: proposal.id })
                )
              }
              reject={(reason) =>
                void run(() =>
                  client.request(RejectLateLwpCorrectionDocument, {
                    proposalId: proposal.id,
                    reason,
                  })
                )
              }
            />
          ))}
        </tbody>
      </table>
      {page.rows.length === 0 && <p>No corrections in this view.</p>}
      <Button
        disabled={busy || loading || history.length === 0}
        onClick={() => void load(history[history.length - 1] ?? null, history.slice(0, -1), state)}
      >
        Previous corrections
      </Button>
      <Button
        disabled={busy || loading || !page.next_cursor}
        onClick={() => void load(page.next_cursor, [...history, cursor], state)}
      >
        Next corrections
      </Button>
    </section>
  );
};
