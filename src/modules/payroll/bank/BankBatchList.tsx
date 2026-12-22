import { useCallback, useState } from 'react';

import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';

import type { BankApi } from './bankApi';
import { formatMinor } from './bankModel';
import { useBankQuery } from './useBankQuery';

export const BankBatchList = ({
  api,
  month,
  year,
  revision,
  onSelect,
}: {
  api: BankApi;
  month: number;
  year: number;
  revision: number;
  onSelect: (id: string) => void;
}) => {
  const [after, setAfter] = useState<string | null>(null);
  const load = useCallback(() => {
    void revision;
    return api.batches(month, year, after);
  }, [api, month, year, after, revision]);
  const result = useBankQuery(load);
  return (
    <Card title="Frozen payment batches">
      {result.error && <p role="alert">{result.error}</p>}
      {result.loading && <p role="status">Loading batches…</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              <th scope="col">Value date</th>
              <th scope="col">Instructions</th>
              <th scope="col">Total (INR)</th>
              <th scope="col">Status</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {result.data?.items.map((batch) => (
              <tr key={batch.id}>
                <td>{batch.valueDate}</td>
                <td>{batch.count}</td>
                <td>{formatMinor(batch.totalMinor)}</td>
                <td>{batch.status}</td>
                <td>
                  <Button variant="outline" onClick={() => onSelect(batch.id)}>
                    Review batch {batch.id.slice(0, 8)}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!result.loading && result.data?.items.length === 0 && (
        <p>No payment batches for this month.</p>
      )}
      <div className="flex gap-2">
        <Button variant="outline" disabled={!after} onClick={() => setAfter(null)}>
          First batches
        </Button>
        <Button
          variant="outline"
          disabled={!result.data?.next}
          onClick={() => setAfter(result.data?.next ?? null)}
        >
          Next batches
        </Button>
      </div>
    </Card>
  );
};
