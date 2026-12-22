import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';

import type { useFnfCases } from './useFnfCases';

export const FnfCasesList = ({ state }: { state: ReturnType<typeof useFnfCases> }) => {
  const { cases, cursor, next, selected, setSelected, error, load } = state;
  return (
    <Card title="Full and final statements">
      <p>
        HR approves separation separately. Finance prepares actual sources, an independent checker
        approves the exact revision, and authorized issuance preserves cash and recovery balances.
      </p>
      {error && <p role="alert">{error}</p>}
      <label>
        Approved separation
        <select value={selected} onChange={(event) => setSelected(event.target.value)}>
          <option value="">Choose an approved separation</option>
          {cases.map((item) => (
            <option key={item.separationId} value={item.separationId}>
              {item.employeeCode} · {item.employeeName} · {item.status}
            </option>
          ))}
        </select>
      </label>
      {next && cursor && (
        <Button onClick={() => void load(cursor)}>Load more approved separations</Button>
      )}
    </Card>
  );
};
