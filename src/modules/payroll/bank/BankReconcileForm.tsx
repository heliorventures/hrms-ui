import { useState } from 'react';

import Button from '../../../components/common/Button';

import type { BankApi } from './bankApi';
import { type BatchDetail, type BatchItem, formatMinor } from './bankModel';
import { BankPaymentProof } from './BankPaymentProof';
import { useBankCommand } from './useBankCommand';

export const BankReconcileForm = ({
  api,
  batch,
  item,
  onAccepted,
}: {
  api: BankApi;
  batch: BatchDetail;
  item: BatchItem;
  onAccepted: () => void;
}) => {
  const [outcome, setOutcome] = useState('UNKNOWN');
  const [amount, setAmount] = useState('');
  const [account, setAccount] = useState('');
  const [reference, setReference] = useState('');
  const [proof, setProof] = useState('');
  const [reason, setReason] = useState('');
  const [checked, setChecked] = useState(false);
  const command = useBankCommand();
  const paid = outcome === 'PAID';
  const missingPaymentProof = paid && [amount, account, reference].some((value) => !value.trim());
  const save = () => {
    if (!checked) return;
    const input = {
      batchId: batch.id,
      itemId: item.id,
      outcome,
      amount: paid ? amount : null,
      accountReference: paid ? account : null,
      externalReference: paid ? reference : null,
      reason,
      evidence: { documentReference: proof },
    };
    void command.run(input, (requestId) => api.reconcile({ ...input, requestId }), onAccepted);
  };
  return (
    <section className="space-y-3 rounded border p-3" aria-label="Record bank outcome">
      <h4>
        {item.employeeCode} · {item.beneficiaryName} · instructed INR{' '}
        {formatMinor(item.amountMinor)}
      </h4>
      <p>
        Unknown outcomes keep the unpaid amount reserved. Record a rejection or cancellation only
        with conclusive evidence. Confirmed partial payments leave the rest reserved.
      </p>
      <fieldset disabled={command.busy} className="flex flex-wrap gap-3">
        <label>
          Payment outcome{' '}
          <select
            value={outcome}
            onChange={(event) => {
              setOutcome(event.target.value);
              setChecked(false);
            }}
          >
            <option value="UNKNOWN">Unknown / awaiting bank confirmation</option>
            <option value="PAID">Confirmed payment</option>
            <option value="REJECTED">Bank rejected</option>
            <option value="CANCELLED">Bank cancellation confirmed</option>
            {!batch.exportedAt && item.settledMinor === '0' && (
              <option value="NEVER_SUBMITTED">Never submitted</option>
            )}
          </select>
        </label>
        {paid && (
          <BankPaymentProof
            amount={amount}
            account={account}
            reference={reference}
            onAmount={setAmount}
            onAccount={setAccount}
            onReference={setReference}
          />
        )}
        <label>
          Evidence reference{' '}
          <input value={proof} maxLength={500} onChange={(event) => setProof(event.target.value)} />
        </label>
        <label>
          Outcome reason{' '}
          <input
            value={reason}
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => setChecked(event.target.checked)}
          />{' '}
          I verified this outcome against the evidence.
        </label>
      </fieldset>
      {command.error && <p role="alert">{command.error}</p>}
      <Button
        busy={command.busy}
        disabled={
          !checked || proof.trim().length < 3 || reason.trim().length < 5 || missingPaymentProof
        }
        onClick={save}
      >
        Record outcome
      </Button>
    </section>
  );
};
