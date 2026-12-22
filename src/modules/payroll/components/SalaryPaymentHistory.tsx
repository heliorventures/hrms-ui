import type { GraphQLClient } from 'graphql-request';
import { useState } from 'react';

import Button from '../../../components/common/Button';
import { formatInr } from '../payrollFormatters';

import { SalaryPaymentCorrectionForm } from './SalaryPaymentCorrectionForm';

export type SalaryPaymentRow = {
  id: string;
  year: number;
  month: number;
  amount_minor: number;
  application?: { applied_minor: number } | null;
  corrections?: {
    id: string;
    amount_minor: number;
    kind: string;
    reason: string;
    value_date: string;
  }[];
};
type Props = {
  payments: SalaryPaymentRow[];
  client: GraphQLClient;
  employee: string;
  canCorrect: boolean;
  busy: boolean;
  run: (work: () => Promise<unknown>) => Promise<void>;
};
export const SalaryPaymentHistory = ({
  payments,
  client,
  employee,
  canCorrect,
  busy,
  run,
}: Props) => {
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <ul className="space-y-3">
      {payments.map((payment) => (
        <li key={payment.id}>
          <p>
            {payment.month}/{payment.year}: salary already paid{' '}
            {formatInr(payment.amount_minor / 100)} ·{' '}
            {payment.application
              ? 'Applied to a generated salary payable'
              : 'Awaiting salary generation'}
          </p>
          <ul>
            {(payment.corrections ?? []).map((correction) => (
              <li key={correction.id}>
                {correction.value_date}: {correction.kind.replace(/_/g, ' ')}{' '}
                {formatInr(correction.amount_minor / 100)} · {correction.reason}
              </li>
            ))}
          </ul>
          {canCorrect && (
            <Button disabled={busy} onClick={() => setEditing(payment.id)}>
              Correct salary payment
            </Button>
          )}
          {canCorrect && editing === payment.id && (
            <SalaryPaymentCorrectionForm
              key={payment.id}
              client={client}
              employee={employee}
              payment={payment.id}
              busy={busy}
              run={run}
              onSaved={() => setEditing(null)}
            />
          )}
        </li>
      ))}
    </ul>
  );
};
