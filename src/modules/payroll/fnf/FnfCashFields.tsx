import Button from '../../../components/common/Button';
import { formatMinor } from '../bank/bankModel';

import type { useFnfCashWorkspace } from './useFnfCashWorkspace';

type Cash = ReturnType<typeof useFnfCashWorkspace>;

export const FnfCashFields = ({
  cash,
  candidate,
}: {
  cash: Cash;
  candidate: NonNullable<Cash['candidate']>;
}) => {
  const {
    amount,
    setAmount,
    accountReference,
    setAccount,
    externalReference,
    setReference,
    valueDate,
    setDate,
    evidence,
    setEvidence,
    reason,
    setReason,
    checked,
    setChecked,
    command,
    save,
  } = cash;
  return (
    <>
      <p>
        Issued INR {formatMinor(candidate.issuedMinor)}; outstanding INR{' '}
        {formatMinor(candidate.outstandingMinor)}; available INR{' '}
        {formatMinor(candidate.availableMinor)}.
      </p>
      <label>
        Actual cash amount{' '}
        <input
          value={amount}
          inputMode="decimal"
          onChange={(event) => setAmount(event.target.value)}
        />
      </label>
      <label>
        Paying account reference{' '}
        <input
          value={accountReference}
          maxLength={160}
          onChange={(event) => setAccount(event.target.value)}
        />
      </label>
      <label>
        Payment reference{' '}
        <input
          value={externalReference}
          maxLength={160}
          onChange={(event) => setReference(event.target.value)}
        />
      </label>
      <label>
        Actual payment date{' '}
        <input type="date" value={valueDate} onChange={(event) => setDate(event.target.value)} />
      </label>
      <label>
        Payment evidence reference{' '}
        <input
          value={evidence}
          maxLength={500}
          onChange={(event) => setEvidence(event.target.value)}
        />
      </label>
      <label>
        Payment reason{' '}
        <input value={reason} maxLength={500} onChange={(event) => setReason(event.target.value)} />
      </label>
      <label>
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => setChecked(event.target.checked)}
        />{' '}
        I verified the actual cash payment against the evidence.
      </label>
      {command.error && <p role="alert">{command.error}</p>}
      <Button
        busy={command.busy}
        disabled={
          !checked ||
          BigInt(candidate.availableMinor) <= 0n ||
          !amount.trim() ||
          !accountReference.trim() ||
          !externalReference.trim() ||
          !valueDate ||
          evidence.trim().length < 3 ||
          reason.trim().length < 5
        }
        onClick={save}
      >
        Record cash payment
      </Button>
    </>
  );
};
