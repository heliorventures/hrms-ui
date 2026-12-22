import type { GraphQLClient } from 'graphql-request';

import Button from '../../../components/common/Button';
import { formatMinor } from '../bank/bankModel';

import { RefundPaymentFields } from './RefundPaymentFields';
import { useSalaryPaymentRefund } from './useSalaryPaymentRefund';

type State = ReturnType<typeof useSalaryPaymentRefund>;

const RefundPicker = ({ state }: { state: State }) => {
  const { list, command, form } = state;
  return (
    <>
      <label>
        Salary correction refund
        <select
          disabled={list.loading || command.busy}
          value={form.selected}
          onChange={(event) => state.select(event.target.value)}
        >
          <option value="">Choose a refund</option>
          {list.items.map((item) => (
            <option key={item.correctionId} value={item.correctionId}>
              {item.employeeCode} · {item.employeeName} · available INR{' '}
              {formatMinor(item.availableMinor)}
            </option>
          ))}
        </select>
      </label>
      {list.next && (
        <Button
          type="button"
          disabled={list.loading || command.busy}
          onClick={() => void list.load(list.next)}
        >
          Load more refunds
        </Button>
      )}
    </>
  );
};

const needsInitialLoad = (list: State['list']) => !list.loaded && !list.error;
const isEmptyList = (list: State['list']) => list.loaded && list.items.length === 0;

const RefundListStatus = ({ state }: { state: State }) => {
  const { list, notice, command } = state;
  const showLoad = needsInitialLoad(list);
  const empty = isEmptyList(list);
  const busy = list.loading || command.busy;
  return (
    <>
      {notice && <p role="status">{notice}</p>}
      {list.error && (
        <p role="alert">
          {notice
            ? 'The transaction was recorded, but the refund list could not be refreshed. '
            : ''}
          {list.error}
        </p>
      )}
      {command.error && <p role="alert">{command.error}</p>}
      {showLoad && (
        <Button type="button" disabled={busy} onClick={() => void list.load()}>
          {list.loading ? 'Loading refunds…' : 'Load refunds'}
        </Button>
      )}
      {empty && <p>No reviewed salary refund is available.</p>}
      {list.error && (
        <Button type="button" disabled={busy} onClick={() => void list.load()}>
          Reload refunds
        </Button>
      )}
    </>
  );
};

export const SalaryPaymentRefundWorkspace = ({ client }: { client: GraphQLClient }) => {
  const state = useSalaryPaymentRefund(client);
  return (
    <section aria-label="Salary payment refunds" className="space-y-3">
      <h2>Salary payment refunds</h2>
      <p>Record a payment or an observed return for a reviewed salary correction refund.</p>
      <RefundListStatus state={state} />
      <RefundPicker state={state} />
      {state.candidate && <RefundPaymentFields state={state} candidate={state.candidate} />}
    </section>
  );
};
