import type { GraphQLClient } from 'graphql-request';

import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import Input from '../../../components/common/Input';
import LoanFields from '../../loans/LoanFields';
import { yesNo } from '../../loans/loanForm';

import { useFnfPolicy } from './useFnfPolicy';

export const FnfPolicyEditor = ({ client }: { client: GraphQLClient }) => {
  const { values, setValues, date, setDate, current, message, busy, run } = useFnfPolicy(client);
  return (
    <Card title="Effective full and final policy">
      <p>
        Use reviewed policy and legal evidence. Valuation uses the frozen issued monthly salary
        basis, rounds once to paise with HALF_UP, and collects permitted other recoveries before
        Loans. No statutory eligibility or tax exemption is assumed.
      </p>
      <div className="flex gap-2">
        <Input
          type="date"
          label="Effective from / policy review date"
          value={date}
          disabled={busy}
          onChange={(event) => setDate(event.target.value)}
        />
        <Button disabled={busy || !date} onClick={() => void run(false)}>
          Load current revision
        </Button>
      </div>
      {current && (
        <>
          <p>
            Latest published revision {current.latestRevision}; effective revision{' '}
            {current.policy?.revision ?? 'unconfigured'}.
          </p>
          <fieldset disabled={busy}>
            <LoanFields
              values={values}
              onChange={(key, value) => setValues((prior) => ({ ...prior, [key]: value }))}
              fields={[
                { key: 'divisor', label: 'Approved daily divisor (days)', type: 'integer' },
                { key: 'cap', label: 'Maximum encashable days (whole or half)', type: 'decimal' },
                {
                  key: 'leave',
                  label: 'Eligible encashment leave types',
                  type: 'multi',
                  optional: true,
                  options: current.leaveTypes.map((type) => ({ value: type.id, label: type.name })),
                },
                {
                  key: 'notice',
                  label: 'Notice service starts',
                  options: [
                    { value: 'RESIGNATION_DATE', label: 'On resignation date' },
                    { value: 'DAY_AFTER_RESIGNATION', label: 'Day after resignation' },
                  ],
                },
                {
                  key: 'other',
                  label: 'Permit reviewed other set-off from eligible payments',
                  options: yesNo,
                },
                {
                  key: 'loan',
                  label: 'Permit reviewed Loan set-off from eligible payments',
                  options: yesNo,
                },
                { key: 'policyRef', label: 'Company policy evidence reference' },
                { key: 'legalRef', label: 'Legal / jurisdiction assessment reference' },
                { key: 'reason', label: 'Policy change reason', type: 'textarea' },
              ]}
            />
          </fieldset>
          <Button disabled={busy} onClick={() => void run(true)}>
            Publish effective policy revision
          </Button>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </Card>
  );
};
