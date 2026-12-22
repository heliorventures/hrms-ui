import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';
import { formatMinor } from '../bank/bankModel';

import { positiveMinor, refundCapacity, refundReady, type RefundCandidate } from './refundModel';
import type { useSalaryPaymentRefund } from './useSalaryPaymentRefund';

type State = ReturnType<typeof useSalaryPaymentRefund>;

const RefundReturnSelector = ({
  state,
  candidate,
}: {
  state: State;
  candidate: RefundCandidate;
}) => (
  <label>
    Original refund payment
    <select
      value={state.form.settlementId}
      onChange={(event) => state.change('settlementId', event.target.value)}
    >
      <option value="">Choose a payment</option>
      {candidate.settlements.map((item) => (
        <option
          key={item.settlementId}
          value={item.settlementId}
          disabled={BigInt(item.amountMinor) <= BigInt(item.reversedMinor)}
        >
          {item.paymentReference} · returnable INR{' '}
          {formatMinor((BigInt(item.amountMinor) - BigInt(item.reversedMinor)).toString())}
        </option>
      ))}
    </select>
  </label>
);

const RefundEvidenceFields = ({ state }: { state: State }) => {
  const { form, change } = state;
  return (
    <>
      <Input
        label={form.mode === 'PAY' ? 'Actual payment date' : 'Actual return date'}
        type="date"
        value={form.valueDate}
        onChange={(event) => change('valueDate', event.target.value)}
      />
      {form.mode === 'PAY' && (
        <Input
          label="Paying account reference"
          maxLength={160}
          value={form.accountReference}
          onChange={(event) => change('accountReference', event.target.value)}
        />
      )}
      <Input
        label={form.mode === 'PAY' ? 'Payment reference' : 'Return reference'}
        maxLength={160}
        value={form.externalReference}
        onChange={(event) => change('externalReference', event.target.value)}
      />
      <Input
        label="Evidence reference"
        maxLength={500}
        value={form.evidenceReference}
        onChange={(event) => change('evidenceReference', event.target.value)}
      />
      <Input
        label="Reason"
        maxLength={500}
        value={form.reason}
        onChange={(event) => change('reason', event.target.value)}
      />
      <label>
        <input
          type="checkbox"
          checked={form.checked}
          onChange={(event) => change('checked', event.target.checked)}
        />{' '}
        I verified the amount, date and evidence.
      </label>
    </>
  );
};

export const RefundPaymentFields = ({
  state,
  candidate,
}: {
  state: State;
  candidate: RefundCandidate;
}) => {
  const { form, settlement, change, command } = state;
  const capacity = refundCapacity(form, candidate, settlement);
  const entered = positiveMinor(form.amount);
  return (
    <fieldset disabled={state.list.loading || command.busy}>
      <p>
        Refund INR {formatMinor(candidate.amountMinor)}; outstanding INR{' '}
        {formatMinor(candidate.outstandingMinor)}; available INR{' '}
        {formatMinor(candidate.availableMinor)}.
      </p>
      <label>
        Action
        <select
          value={form.mode}
          onChange={(event) => state.changeMode(event.target.value as 'PAY' | 'RETURN')}
        >
          <option value="PAY">Record refund payment</option>
          <option value="RETURN">Record payment return</option>
        </select>
      </label>
      {form.mode === 'RETURN' && <RefundReturnSelector state={state} candidate={candidate} />}
      <Input
        label={form.mode === 'PAY' ? 'Refund amount' : 'Returned amount'}
        value={form.amount}
        inputMode="decimal"
        onChange={(event) => change('amount', event.target.value)}
      />
      {entered !== null && entered > capacity && (
        <p role="alert">
          Amount exceeds the available {form.mode === 'PAY' ? 'refund' : 'original payment'}.
        </p>
      )}
      <RefundEvidenceFields state={state} />
      <Button
        type="button"
        disabled={!refundReady(form, capacity, !!settlement) || state.list.loading || command.busy}
        onClick={state.save}
      >
        {form.mode === 'PAY' ? 'Record refund payment' : 'Record payment return'}
      </Button>
    </fieldset>
  );
};
