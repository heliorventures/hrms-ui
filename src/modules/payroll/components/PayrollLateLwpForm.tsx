import type { GraphQLClient } from 'graphql-request';
import { useState } from 'react';

import {
  LateLwpCorrectionPreviewDocument,
  ProposeLateLwpCorrectionDocument,
} from '../../../api/graphql/graphql';
import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import { formatInr } from '../payrollFormatters';

type Preview = { source_version: string; evidence: { gross_signed_minor: number } };
type Props = {
  client: GraphQLClient;
  payslips: { id: string; year: number; month: number }[];
  busy: boolean;
  run: (work: () => Promise<unknown>) => Promise<void>;
};
export const PayrollLateLwpForm = ({ client, payslips, busy, run }: Props) => {
  const [slip, setSlip] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [assessment, setAssessment] = useState('');
  const [reason, setReason] = useState('');
  const [netReviewed, setNetReviewed] = useState(false);
  const load = async () => {
    setLoading(true);
    setMessage('');
    try {
      const value = await client.request<{ lateLwpCorrectionPreview: Preview }>(
        LateLwpCorrectionPreviewDocument,
        { payslipId: slip }
      );
      setPreview(value.lateLwpCorrectionPreview);
    } catch (cause) {
      setMessage(graphQlUserMessage(cause));
    } finally {
      setLoading(false);
    }
  };
  const propose = () => {
    if (!preview) return;
    void run(() =>
      client.request(ProposeLateLwpCorrectionDocument, {
        payslipId: slip,
        sourceVersion: preview.source_version,
        assessment: {
          gross_signed_minor: preview.evidence.gross_signed_minor,
          net_signed_minor: preview.evidence.gross_signed_minor,
          employee_statutory_signed_minor: 0,
          tds_signed_minor: 0,
          settlement_basis: 'REVIEWED_NET_ONLY',
          assessment_reference: assessment,
        },
        reason,
      })
    );
  };
  return (
    <section className="grid gap-3 md:grid-cols-2">
      <h4 className="font-semibold md:col-span-2">Late approved LWP correction</h4>
      {message && <p role="alert">{message}</p>}
      <label>
        Original finalized payslip
        <select
          value={slip}
          disabled={busy || loading}
          onChange={(event) => {
            setSlip(event.target.value);
            setPreview(null);
            setNetReviewed(false);
          }}
        >
          <option value="">Select original period</option>
          {payslips.map((item) => (
            <option key={item.id} value={item.id}>
              {item.month}/{item.year}
            </option>
          ))}
        </select>
      </label>
      <Button disabled={busy || loading || !slip} onClick={() => void load()}>
        Review signed difference
      </Button>
      {preview && (
        <>
          <p>
            Unallocated signed difference: {formatInr(preview.evidence.gross_signed_minor / 100)}. A
            positive amount refunds salary; a negative amount recovers it within the published
            salary protection policy.
          </p>
          <Input
            label="Correction assessment evidence reference"
            value={assessment}
            onChange={(event) => setAssessment(event.target.value)}
          />
          <Input
            label="Correction reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <label>
            <input
              type="checkbox"
              checked={netReviewed}
              onChange={(event) => setNetReviewed(event.target.checked)}
            />
            Reviewed assessment confirms net-only settlement with zero contribution and withholding
            revision. Other cases require statutory review.
          </label>
          <Button disabled={busy || loading || !netReviewed} onClick={propose}>
            Submit correction for independent review
          </Button>
        </>
      )}
    </section>
  );
};
