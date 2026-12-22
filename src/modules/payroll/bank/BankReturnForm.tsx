import { useState } from 'react';

import Button from '../../../components/common/Button';

import type { BankApi } from './bankApi';
import { formatMinor, type BatchItem } from './bankModel';
import { useBankCommand } from './useBankCommand';

export const BankReturnForm = ({
  api,
  batchId,
  item,
  onAccepted,
}: {
  api: BankApi;
  batchId: string;
  item: BatchItem;
  onAccepted: () => void;
}) => {
  const settlements = (item.settlements ?? []).filter(
    (row) => BigInt(row.amountMinor) > BigInt(row.reversedMinor)
  );
  const [settlementId, setSettlementId] = useState(settlements[0]?.id ?? '');
  const [amount, setAmount] = useState('');
  const [externalReference, setExternalReference] = useState('');
  const [evidence, setEvidence] = useState('');
  const [reason, setReason] = useState('');
  const [checked, setChecked] = useState(false);
  const command = useBankCommand();
  const save = () => {
    const input = {
      batchId,
      itemId: item.id,
      settlementId,
      amount,
      externalReference,
      evidence,
      reason,
    };
    void command.run(input, (requestId) => api.recordReturn({ ...input, requestId }), onAccepted);
  };
  return (
    <section aria-label="Record bank return" className="space-y-3 rounded border p-3">
      <p>Select the original cash entry and record the bank&apos;s observed return.</p>
      <label>
        Original cash settlement{' '}
        <select value={settlementId} onChange={(event) => setSettlementId(event.target.value)}>
          {settlements.map((row) => (
            <option key={row.id} value={row.id}>
              {row.externalReference || row.id} · returnable INR{' '}
              {formatMinor(String(BigInt(row.amountMinor) - BigInt(row.reversedMinor)))}
            </option>
          ))}
        </select>
      </label>
      <label>
        Returned amount{' '}
        <input
          value={amount}
          inputMode="decimal"
          onChange={(event) => setAmount(event.target.value)}
        />
      </label>
      <label>
        Return reference{' '}
        <input
          value={externalReference}
          maxLength={160}
          onChange={(event) => setExternalReference(event.target.value)}
        />
      </label>
      <label>
        Return evidence reference{' '}
        <input
          value={evidence}
          maxLength={500}
          onChange={(event) => setEvidence(event.target.value)}
        />
      </label>
      <label>
        Return reason{' '}
        <input value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} />
      </label>
      <label>
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => setChecked(event.target.checked)}
        />{' '}
        I verified the return against the evidence.
      </label>
      {command.error && <p role="alert">{command.error}</p>}
      <Button
        busy={command.busy}
        disabled={
          !checked ||
          !settlementId ||
          !amount.trim() ||
          !externalReference.trim() ||
          evidence.trim().length < 3 ||
          reason.trim().length < 5
        }
        onClick={save}
      >
        Record return
      </Button>
    </section>
  );
};
