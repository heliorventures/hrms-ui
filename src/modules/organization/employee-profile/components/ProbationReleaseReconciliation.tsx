import type { GraphQLClient } from 'graphql-request';
import { useEffect, useState } from 'react';

import RECONCILIATION from '../../../../api/documents/probationReleaseReconciliation.graphql?raw';
import { useAuth } from '../../../../contexts/AuthContext';
import { graphQlUserMessage } from '../../../../utils/graphqlUserMessage';

type Row = {
  leaveTypeId: string;
  leaveTypeName: string;
  earningYear: number;
  earned: string;
  expired: string;
  carried: string;
  released: string;
  expiryMode: string;
  asOf: string;
  revision: number;
};
export const ProbationReleaseReconciliation = ({
  client,
  employeeId,
}: {
  client: GraphQLClient;
  employeeId: string;
}) => {
  const { can } = useAuth();
  const allowed =
    can('employee:probation_manage') ||
    can('employee:probation_hod') ||
    can('employee:probation_hr');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!allowed) return;
    let active = true;
    setRows(null);
    setError('');
    void client
      .request<{ probationReleaseReconciliation: Row[] }>(RECONCILIATION, { employeeId })
      .then((result) => {
        if (active) setRows(result.probationReleaseReconciliation);
      })
      .catch((err: unknown) => {
        if (active) setError(graphQlUserMessage(err));
      });
    return () => {
      active = false;
    };
  }, [allowed, client, employeeId]);
  if (!allowed) return null;
  return (
    <section aria-label="Leave release reconciliation">
      <h5>Leave release reconciliation</h5>
      <p>
        For a closed year, released days are newly carried into the following year; the current year
        shows newly posted accrual. Rows are year-by-year movements and should not be added
        together.
      </p>
      {error ? <p role="alert">{error}</p> : null}
      {rows?.length === 0 ? <p>No reconciliation has been recorded yet.</p> : null}
      {rows?.length ? (
        <table>
          <thead>
            <tr>
              <th>Leave type</th>
              <th>Year</th>
              <th>Earned</th>
              <th>Expired</th>
              <th>Carried</th>
              <th>Released</th>
              <th>Expiry policy</th>
              <th>As of</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.leaveTypeId}-${row.earningYear}`}>
                <td>{row.leaveTypeName}</td>
                <td>{row.earningYear}</td>
                <td>{row.earned}</td>
                <td>{row.expired}</td>
                <td>{row.carried}</td>
                <td>{row.released}</td>
                <td>{row.expiryMode.replace(/_/g, ' ')}</td>
                <td>{row.asOf}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
};
