import type { GraphQLClient } from 'graphql-request';
import { useMemo, useState } from 'react';

import Card from '../../../components/common/Card';
import { useOwnerKey } from '../../../hooks/useOwnerKey';
import { PAYROLL_MONTHS } from '../payrollFormatters';

import { bankApi } from './bankApi';
import { BankBatchDetails } from './BankBatchDetails';
import { BankBatchList } from './BankBatchList';
import { BankBatchPrepare } from './BankBatchPrepare';
import { BankTemplateManager } from './BankTemplateManager';
import { useBankPermissions } from './useBankPermissions';

const BankCompanyWorkspace = ({ client }: { client: GraphQLClient }) => {
  const permissions = useBankPermissions();
  const api = useMemo(() => bankApi(client), [client]);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());
  const [revision, setRevision] = useState(0);
  const [batchId, setBatchId] = useState<string | null>(null);
  const readPayments = permissions.prepare || permissions.export || permissions.reconcile;
  const changed = () => setRevision((old) => old + 1);
  return (
    <section aria-label="Bank CSV payments" className="space-y-3">
      {permissions.configure && <BankTemplateManager api={api} />}
      {readPayments && (
        <>
          <Card title="Salary payments">
            <p>
              Generate a reviewed CSV for your bank. Downloading the file keeps payments pending
              until their bank outcomes are recorded.
            </p>
            <div className="flex flex-wrap gap-3">
              <label>
                Salary month{' '}
                <select
                  value={month}
                  onChange={(event) => {
                    setMonth(Number(event.target.value));
                    setBatchId(null);
                  }}
                >
                  {PAYROLL_MONTHS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Salary year{' '}
                <input
                  type="number"
                  min={2000}
                  max={2200}
                  value={year}
                  onChange={(event) => {
                    setYear(Number(event.target.value));
                    setBatchId(null);
                  }}
                />
              </label>
            </div>
          </Card>
          {permissions.prepare && (
            <BankBatchPrepare
              key={`${year}-${month}-${revision}`}
              api={api}
              month={month}
              year={year}
              onPrepared={(batch) => {
                setBatchId(batch.id);
                changed();
              }}
            />
          )}
          <BankBatchList
            key={`${year}-${month}`}
            api={api}
            month={month}
            year={year}
            revision={revision}
            onSelect={setBatchId}
          />
          {batchId && (
            <BankBatchDetails
              key={batchId}
              api={api}
              batchId={batchId}
              permissions={permissions}
              onChanged={changed}
            />
          )}
        </>
      )}
    </section>
  );
};

export const BankPaymentsWorkspace = ({ client }: { client: GraphQLClient }) => {
  const key = useOwnerKey(client);
  return <BankCompanyWorkspace key={key} client={client} />;
};
