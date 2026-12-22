import Button from '../../../components/common/Button';

import { type BatchItem, formatMinor } from './bankModel';

export const BankBatchItems = ({
  items,
  canReconcile,
  onOutcome,
  onReturn,
}: {
  items: BatchItem[];
  canReconcile: boolean;
  onOutcome: (item: BatchItem) => void;
  onReturn: (item: BatchItem) => void;
}) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left text-sm">
      <thead>
        <tr>
          <th scope="col">Employee</th>
          <th scope="col">Beneficiary</th>
          <th scope="col">Account</th>
          <th scope="col">Instructed (INR)</th>
          <th scope="col">Confirmed paid (INR)</th>
          <th scope="col">Returned (INR)</th>
          <th scope="col">State</th>
          <th scope="col">Action</th>
        </tr>
      </thead>
      <tbody>
        {items.map((row) => (
          <tr key={row.id}>
            <td>{row.employeeCode}</td>
            <td>{row.beneficiaryName}</td>
            <td>
              {row.maskedAccount} · {row.ifsc}
            </td>
            <td>{formatMinor(row.amountMinor)}</td>
            <td>{formatMinor(row.settledMinor)}</td>
            <td>{formatMinor(row.reversedMinor)}</td>
            <td>{row.state}</td>
            <td>
              {canReconcile && row.state === 'PAYMENT_HELD' && (
                <Button variant="outline" onClick={() => onOutcome(row)}>
                  Record outcome for {row.employeeCode}
                </Button>
              )}
              {canReconcile &&
                ['PAYMENT_HELD', 'SETTLED', 'RELEASED'].includes(row.state) &&
                row.settlements?.some(
                  (cash) => BigInt(cash.amountMinor) > BigInt(cash.reversedMinor)
                ) && (
                  <Button variant="outline" onClick={() => onReturn(row)}>
                    Record return for {row.employeeCode}
                  </Button>
                )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const BankReturnHistory = ({ items }: { items: BatchItem[] }) =>
  items.some((row) => row.settlements?.some((cash) => cash.returns?.length)) && (
    <details>
      <summary>Recorded bank returns</summary>
      {items.flatMap((row) =>
        (row.settlements ?? []).flatMap((cash) =>
          (cash.returns ?? []).map((entry) => (
            <p key={entry.id}>
              {row.employeeCode} · original {cash.externalReference} · returned INR{' '}
              {formatMinor(entry.amountMinor)} · return reference {entry.externalReference} ·{' '}
              {entry.evidence.reason} · evidence {entry.evidence.evidence.evidenceReference} ·
              recorded {entry.createdAt}
            </p>
          ))
        )
      )}
    </details>
  );
