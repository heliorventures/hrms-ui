import type { GraphQLClient } from 'graphql-request';

import { useAuth } from '../../../../contexts/AuthContext';

import { useProbationHistoryCorrection } from './useProbationHistoryCorrection';

export const ProbationHistoryCorrection = ({
  client,
  employeeId,
}: {
  client: GraphQLClient;
  employeeId: string;
}) => {
  const { can } = useAuth();
  const allowed = can('leave:manage');
  const state = useProbationHistoryCorrection(client, employeeId, allowed);
  if (!allowed) return null;
  return (
    <details>
      <summary>Correct reviewed leave history</summary>
      <p>
        Choose a documented policy correction. Review every earning year and its signed balance
        movements before posting. Existing usage, reservations and encashments are protected.
      </p>
      {state.error ? <p role="alert">{state.error}</p> : null}
      {state.message ? <p role="status">{state.message}</p> : null}
      <label>
        Correction leave type{' '}
        <select value={state.leaveTypeId} onChange={(e) => state.setLeaveTypeId(e.target.value)}>
          <option value="">Select</option>
          {state.types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Reviewed policy correction{' '}
        <select value={state.policyId} onChange={(e) => state.setPolicyId(e.target.value)}>
          <option value="">Select</option>
          {state.policies.map((policy) => (
            <option key={policy.id} value={policy.id}>
              {policy.effectiveFrom}, revision {policy.revision}: {policy.rate} days,{' '}
              {policy.expiryMode.replace(/_/g, ' ')} — {policy.reason}
            </option>
          ))}
        </select>
      </label>
      <label>
        Correction reason{' '}
        <input value={state.reason} onChange={(e) => state.setReason(e.target.value)} />
      </label>
      <button
        type="button"
        disabled={state.busy || !state.policyId || !state.reason.trim()}
        onClick={() => void state.run(false)}
      >
        Preview all years
      </button>
      {state.reviewed ? (
        <>
          <table>
            <thead>
              <tr>
                <th>Year</th>
                <th>Earned</th>
                <th>Expired</th>
                <th>Carried</th>
                <th>Accrual change</th>
                <th>Incoming carry change</th>
              </tr>
            </thead>
            <tbody>
              {state.reviewed.years.map((year) => (
                <tr key={year.year}>
                  <td>{year.year}</td>
                  <td>{year.earned}</td>
                  <td>{year.expired}</td>
                  <td>{year.carried}</td>
                  <td>{year.entitlementDelta}</td>
                  <td>{year.carryDelta}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" disabled={state.busy} onClick={() => void state.run(true)}>
            Apply reviewed correction
          </button>
        </>
      ) : null}
    </details>
  );
};
