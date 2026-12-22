import type { GraphQLClient } from 'graphql-request';
import { useRef, useState } from 'react';

import { CorrectSalaryPrepaymentDocument } from '../../../api/graphql/graphql';
import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';

const initial = { amount: '', date: '', reference: '', evidence: '', reason: '' };
const fields = [
  ['amount', 'Correction amount', 'number'],
  ['date', 'Correction date', 'date'],
  ['reference', 'Correction reference', 'text'],
  ['evidence', 'Correction evidence reference', 'text'],
  ['reason', 'Correction reason', 'text'],
] as const;

type Props = {
  client: GraphQLClient;
  employee: string;
  payment: string;
  busy: boolean;
  run: (work: () => Promise<unknown>) => Promise<void>;
  onSaved: () => void;
};

export const SalaryPaymentCorrectionForm = ({
  client,
  employee,
  payment,
  busy,
  run,
  onSaved,
}: Props) => {
  const [form, setForm] = useState(initial);
  const [kind, setKind] = useState('RETURNED_FUNDS');
  const receipt = useRef<{ payload: string; key: string } | null>(null);
  const ready =
    /^\d+(\.\d{1,2})?$/.test(form.amount) &&
    Number(form.amount) > 0 &&
    form.date.length === 10 &&
    [form.reference, form.evidence, form.reason].every((value) => value.trim().length >= 5);
  const submit = () =>
    run(async () => {
      const payload = {
        employee_id: employee,
        prepayment_id: payment,
        kind,
        amount: form.amount,
        value_date: form.date,
        external_reference: form.reference.trim(),
        evidence_reference: form.evidence.trim(),
        reason: form.reason.trim(),
      };
      const fingerprint = JSON.stringify(payload);
      if (receipt.current?.payload !== fingerprint) {
        receipt.current = { payload: fingerprint, key: crypto.randomUUID() };
      }
      const result = await client.request(CorrectSalaryPrepaymentDocument, {
        input: { ...payload, command_key: receipt.current.key },
      });
      onSaved();
      return result;
    });
  return (
    <section className="grid gap-3 md:grid-cols-2" aria-label="Salary payment correction">
      <p className="md:col-span-2">
        The original payment and payslip remain in history. Record returned funds or correct an
        erroneous record with supporting evidence.
      </p>
      <label>
        Correction type
        <select value={kind} disabled={busy} onChange={(event) => setKind(event.target.value)}>
          <option value="RETURNED_FUNDS">Funds actually returned</option>
          <option value="MISTAKEN_RECORD">Incorrect payment record</option>
        </select>
      </label>
      {fields.map(([key, label, type]) => (
        <Input
          key={key}
          label={label}
          type={type}
          value={form[key]}
          disabled={busy}
          onChange={(event) => setForm((prior) => ({ ...prior, [key]: event.target.value }))}
        />
      ))}
      <Button disabled={busy || !ready} onClick={() => void submit()}>
        Record evidenced correction
      </Button>
    </section>
  );
};
