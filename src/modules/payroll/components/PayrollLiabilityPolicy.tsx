import type { GraphQLClient } from 'graphql-request';

import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import Input from '../../../components/common/Input';
import { usePayrollLiabilityPolicy } from '../hooks/usePayrollLiabilityPolicy';

const fields = [
  ['effective', 'Effective from', 'date'],
  ['protectedAmount', 'Protected salary amount'],
  ['percent', 'Maximum LWP recovery percentage'],
  ['days', 'Correction cutoff days after original month'],
  ['policyRef', 'Policy evidence reference'],
  ['legalRef', 'Legal assessment reference'],
  ['reason', 'Policy change reason'],
] as const;
export const PayrollLiabilityPolicy = ({
  client,
  canConfigure,
}: {
  client: GraphQLClient;
  canConfigure: boolean;
}) => {
  const state = usePayrollLiabilityPolicy(client, canConfigure);
  if (!canConfigure) return null;
  return (
    <Card title="Late LWP settlement policy">
      <p>
        Current revision {state.current?.revision ?? 'unconfigured'}. Publish reviewed protection,
        recovery order and correction cutoff before allocating signed late LWP. The original payslip
        remains frozen.
      </p>
      {state.scheduled.length > 0 && (
        <p>
          Scheduled revisions:{' '}
          {state.scheduled
            .map((policy) => `${policy.revision} (from ${policy.effective_from})`)
            .join(', ')}
          .
        </p>
      )}
      {state.message && <p role="status">{state.message}</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {fields.map(([key, label, type]) => (
          <Input
            key={key}
            label={label}
            type={type}
            value={state.form[key]}
            onChange={(event) => state.change(key, event.target.value)}
          />
        ))}
        <label>
          Recovery order
          <select
            value={state.form.order}
            onChange={(event) => state.change('order', event.target.value)}
          >
            <option value="LWP_THEN_LOANS">Late LWP then Loans</option>
            <option value="LOANS_THEN_LWP">Loans then late LWP</option>
          </select>
        </label>
        <Button disabled={state.busy || !state.ready} onClick={() => void state.save()}>
          Publish recovery policy revision
        </Button>
      </div>
    </Card>
  );
};
