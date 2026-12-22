import type { GraphQLClient } from 'graphql-request';

import Card from '../../../components/common/Card';
import { formatInr } from '../payrollFormatters';
import type { PayrollReviewPermissions } from '../taxProjectionTypes';

import { LwpCorrectionReview } from './LwpCorrectionReview';
import { PayrollLateLwpForm } from './PayrollLateLwpForm';
import { PayrollSalaryPaymentForm } from './PayrollSalaryPaymentForm';
import { SalaryPaymentHistory } from './SalaryPaymentHistory';
import {
  useEmployeePayableLedger,
  type EmployeePayableLedgerData,
} from './useEmployeePayableLedger';

const Balances = ({ ledger }: { ledger: EmployeePayableLedgerData }) => (
  <table className="w-full text-sm">
    <thead>
      <tr>
        <th>Source</th>
        <th>Direction</th>
        <th>Approved</th>
        <th>Outstanding</th>
        <th>Available</th>
      </tr>
    </thead>
    <tbody>
      {ledger.liabilities.map((line) => (
        <tr key={line.id}>
          <td>{line.source_kind.replace(/_/g, ' ')}</td>
          <td>{line.direction}</td>
          <td>{formatInr(line.amount_minor / 100)}</td>
          <td>{formatInr(line.outstanding_minor / 100)}</td>
          <td>{formatInr(line.available_minor / 100)}</td>
        </tr>
      ))}
    </tbody>
  </table>
);
type Props = {
  client: GraphQLClient;
  employees: { employee_id: string; employee_label?: string }[];
  year: number;
  month: number;
  permissions: PayrollReviewPermissions;
};
export const EmployeePayableLedger = ({ client, employees, year, month, permissions }: Props) => {
  const { employee, ledger, version, message, busy, select, run } =
    useEmployeePayableLedger(client);
  if (!permissions.prepare && !permissions.approve && !permissions.generate) return null;
  return (
    <Card title="Employee payable and payment ledger">
      <p>
        Reimbursements, salary cash already paid, signed corrections and remaining employee balances
        retain their original evidence. Recoverable advances use the Loans ledger and approved
        recovery terms.
      </p>
      <label>
        Employee
        <select value={employee} disabled={busy} onChange={(event) => select(event.target.value)}>
          <option value="">Select employee</option>
          {employees.map((item) => (
            <option key={item.employee_id} value={item.employee_id}>
              {item.employee_label ?? item.employee_id}
            </option>
          ))}
        </select>
      </label>
      {message && <p role="status">{message}</p>}
      {ledger && (
        <>
          <Balances ledger={ledger} />
          <SalaryPaymentHistory
            key={employee}
            payments={ledger.salary_payments}
            client={client}
            employee={employee}
            canCorrect={permissions.prepare}
            busy={busy}
            run={run}
          />
          {permissions.prepare && (
            <>
              <PayrollSalaryPaymentForm
                key={employee}
                client={client}
                employee={employee}
                year={year}
                month={month}
                busy={busy}
                run={run}
              />
              <PayrollLateLwpForm
                key={employee}
                client={client}
                payslips={ledger.payslips}
                busy={busy}
                run={run}
              />
            </>
          )}
          <LwpCorrectionReview
            key={`${employee}:${version}`}
            client={client}
            employee={employee}
            initial={{
              rows: ledger.correction_proposals,
              next_cursor: ledger.correction_next_cursor ?? null,
            }}
            canReview={permissions.approve}
            busy={busy}
            run={run}
          />
        </>
      )}
    </Card>
  );
};
