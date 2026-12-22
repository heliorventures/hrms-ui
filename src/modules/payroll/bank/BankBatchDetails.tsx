import { useCallback, useState } from 'react';

import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import { downloadCsv } from '../payrollCsvDownload';

import type { BankApi } from './bankApi';
import { BankBatchItems, BankReturnHistory } from './BankBatchItems';
import { type BatchItem, formatMinor } from './bankModel';
import { BankReconcileForm } from './BankReconcileForm';
import { BankReturnForm } from './BankReturnForm';
import { useBankCommand } from './useBankCommand';
import type { BankPermissions } from './useBankPermissions';
import { useBankQuery } from './useBankQuery';

const BankBatchLoading = ({ error }: { error: string | null }) => (
  <Card title="Payment batch">
    {error ? <p role="alert">{error}</p> : <p role="status">Loading payment instructions...</p>}
  </Card>
);

export const BankBatchDetails = ({
  api,
  batchId,
  permissions,
  onChanged,
}: {
  api: BankApi;
  batchId: string;
  permissions: BankPermissions;
  onChanged: () => void;
}) => {
  const [revision, setRevision] = useState(0);
  const [item, setItem] = useState<BatchItem | null>(null);
  const [returnedItem, setReturnedItem] = useState<BatchItem | null>(null);
  const [notice, setNotice] = useState('');
  const load = useCallback(() => {
    void revision;
    return api.detail(batchId);
  }, [api, batchId, revision]);
  const result = useBankQuery(load);
  const command = useBankCommand();
  const changed = () => {
    setItem(null);
    setReturnedItem(null);
    setRevision((old) => old + 1);
    onChanged();
  };
  const download = () =>
    void command.run(
      { batchId },
      (requestId) => api.download(batchId, requestId),
      (file) => {
        downloadCsv(file.filename, file.content);
        setNotice('Frozen CSV downloaded. Record the bank’s confirmed outcome after processing.');
        changed();
      }
    );
  const batch = result.data;
  if (!batch) return <BankBatchLoading error={result.error} />;
  return (
    <Card title={`Payment batch · ${batch.status}`}>
      <div className="space-y-3">
        <p>
          {batch.count} instructions · INR {formatMinor(batch.totalMinor)} · Value date{' '}
          {batch.valueDate}
        </p>
        <details>
          <summary>File integrity and audit reference</summary>
          <p className="break-all">
            Batch {batch.id}
            <br />
            SHA-256 {batch.checksum}
          </p>
        </details>
        {notice && <p role="status">{notice}</p>}
        {command.error && <p role="alert">{command.error}</p>}
        {permissions.export && ['PREPARED', 'EXPORTED'].includes(batch.status) && (
          <Button busy={command.busy} onClick={download}>
            Download frozen bank CSV
          </Button>
        )}
        <BankBatchItems
          items={batch.items}
          canReconcile={permissions.reconcile}
          onOutcome={setItem}
          onReturn={setReturnedItem}
        />
        <BankReturnHistory items={batch.items} />
        {item && permissions.reconcile && (
          <BankReconcileForm
            key={item.id}
            api={api}
            batch={batch}
            item={item}
            onAccepted={changed}
          />
        )}
        {returnedItem && permissions.reconcile && (
          <BankReturnForm
            key={returnedItem.id}
            api={api}
            batchId={batch.id}
            item={returnedItem}
            onAccepted={changed}
          />
        )}
      </div>
    </Card>
  );
};
