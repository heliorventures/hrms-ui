import type { GraphQLClient } from 'graphql-request';

import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import { formatMinor } from '../bank/bankModel';

import { FnfCashFields } from './FnfCashFields';
import { FnfCashReturn } from './FnfCashReturn';
import { useFnfCashWorkspace } from './useFnfCashWorkspace';

export const FnfCashWorkspace = ({
  client,
  fnfId,
  onAccepted,
}: {
  client: GraphQLClient;
  fnfId?: string;
  onAccepted?: () => void | Promise<void>;
}) => {
  const cash = useFnfCashWorkspace(client, fnfId, onAccepted);
  const {
    open,
    setOpen,
    items,
    loaded,
    next,
    selected,
    setSelected,
    error,
    notice,
    refreshError,
    setChecked,
    load,
    candidate,
  } = cash;
  return (
    <Card title="F&F cash settlement">
      <FnfCashReturn key={fnfId ?? 'all'} client={client} fnfId={fnfId} onAccepted={onAccepted} />
      <Button
        onClick={() => {
          setOpen(true);
          void load();
        }}
      >
        Record F&F cash payment
      </Button>
      {notice && <p role="status">{notice}</p>}
      {refreshError && <p role="alert">{refreshError}</p>}
      {open && (
        <section aria-label="F&F cash payment" className="space-y-3">
          <p>Record an actual external cash payment using its evidence and value date.</p>
          {error && <p role="alert">{error}</p>}
          {loaded && items.length === 0 && <p>No outstanding issued F&F payable is available.</p>}
          <label>
            Issued F&F payable{' '}
            <select
              value={selected}
              onChange={(event) => {
                setSelected(event.target.value);
                setChecked(false);
              }}
            >
              <option value="">Choose a payable</option>
              {items.map((item) => (
                <option key={item.liabilityId} value={item.liabilityId}>
                  {item.employeeCode} · {item.employeeName} · outstanding INR{' '}
                  {formatMinor(item.outstandingMinor)} · available INR{' '}
                  {formatMinor(item.availableMinor)}
                </option>
              ))}
            </select>
          </label>
          {next && <Button onClick={() => void load(next)}>Load more F&F payables</Button>}
          {candidate && <FnfCashFields cash={cash} candidate={candidate} />}
        </section>
      )}
    </Card>
  );
};
