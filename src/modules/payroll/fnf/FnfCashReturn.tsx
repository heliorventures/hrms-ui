import type { GraphQLClient } from 'graphql-request';

import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';
import { formatMinor } from '../bank/bankModel';

import { useFnfCashReturn, type Candidate } from './useFnfCashReturn';

const CandidateOption = ({ item }: { item: Candidate }) => (
  <option
    value={item.settlementId}
    disabled={BigInt(item.amountMinor) <= BigInt(item.reversedMinor)}
  >
    {item.employeeCode} ? {item.employeeName} ? {item.paymentReference} ? returnable INR{' '}
    {formatMinor((BigInt(item.amountMinor) - BigInt(item.reversedMinor)).toString())}
  </option>
);

export const FnfCashReturn = ({
  client,
  fnfId,
  onAccepted,
}: {
  client: GraphQLClient;
  fnfId?: string;
  onAccepted?: () => void | Promise<void>;
}) => {
  const {
    command,
    open,
    setOpen,
    items,
    next,
    selected,
    setSelected,
    amount,
    setAmount,
    valueDate,
    setValueDate,
    reference,
    setReference,
    evidence,
    setEvidence,
    reason,
    setReason,
    checked,
    setChecked,
    message,
    error,
    candidate,
    load,
    save,
  } = useFnfCashReturn(client, fnfId, onAccepted);
  const ready = [amount, valueDate, reference.trim(), evidence.trim(), reason.trim()].every(
    Boolean
  );

  return (
    <section aria-label="F&F cash returns" className="space-y-2">
      <Button
        type="button"
        onClick={() => {
          setOpen(true);
          void load();
        }}
      >
        Record F&F cash return
      </Button>
      {message && <p role="status">{message}</p>}
      {(error || command.error) && <p role="alert">{error || command.error}</p>}
      {open && (
        <>
          <label>
            Recorded F&F payment
            <select
              value={selected}
              onChange={(event) => {
                setSelected(event.target.value);
                setChecked(false);
              }}
            >
              <option value="">Choose a payment</option>
              {items.map((item) => (
                <CandidateOption key={item.settlementId} item={item} />
              ))}
            </select>
          </label>
          {next && (
            <Button type="button" onClick={() => void load(next)}>
              Load more payments
            </Button>
          )}
          {candidate && (
            <>
              <Input
                label="Returned amount"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
              <Input
                label="Actual return date"
                type="date"
                value={valueDate}
                onChange={(event) => setValueDate(event.target.value)}
              />
              <Input
                label="Return reference"
                value={reference}
                onChange={(event) => setReference(event.target.value)}
              />
              <Input
                label="Return evidence reference"
                value={evidence}
                onChange={(event) => setEvidence(event.target.value)}
              />
              <Input
                label="Return reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
              <label>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => setChecked(event.target.checked)}
                />{' '}
                I verified the returned amount against the evidence.
              </label>
              <Button type="button" disabled={command.busy || !checked || !ready} onClick={save}>
                Record cash return
              </Button>
            </>
          )}
        </>
      )}
    </section>
  );
};
