import type { GraphQLClient } from 'graphql-request';
import { useState } from 'react';

import { RecordSalaryPrepaymentDocument } from '../../../api/graphql/graphql';
import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';

type Props = {
  client: GraphQLClient;
  employee: string;
  year: number;
  month: number;
  busy: boolean;
  run: (work: () => Promise<unknown>) => Promise<void>;
};
const fields = [
  ['amount', 'Observed salary payment amount'],
  ['valueDate', 'Actual value date', 'date'],
  ['account', 'Payment account reference'],
  ['reference', 'External payment reference'],
  ['evidence', 'Payment evidence reference'],
] as const;
export const PayrollSalaryPaymentForm = ({ client, employee, year, month, busy, run }: Props) => {
  const [form, setForm] = useState({
    amount: '',
    valueDate: '',
    account: '',
    reference: '',
    evidence: '',
  });
  return (
    <section className="grid gap-3 md:grid-cols-2">
      <h4 className="font-semibold md:col-span-2">
        Record salary cash already paid for {month}/{year}
      </h4>
      {fields.map(([key, label, type]) => (
        <Input
          key={key}
          label={label}
          type={type}
          value={form[key]}
          onChange={(event) => setForm((prior) => ({ ...prior, [key]: event.target.value }))}
        />
      ))}
      <Button
        disabled={busy}
        onClick={() =>
          void run(() =>
            client.request(RecordSalaryPrepaymentDocument, {
              employeeId: employee,
              year,
              month,
              amount: form.amount,
              valueDate: form.valueDate,
              accountReference: form.account,
              paymentReference: form.reference,
              evidence: { evidence_reference: form.evidence },
              commandKey: crypto.randomUUID(),
            })
          )
        }
      >
        Record actual salary payment
      </Button>
    </section>
  );
};
