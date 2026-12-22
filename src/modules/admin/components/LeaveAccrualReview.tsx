import type { GraphQLClient } from 'graphql-request';

import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';

import LeaveAccrualReviewDetails from './LeaveAccrualReviewDetails';
import LeaveAccrualReviewForm from './LeaveAccrualReviewForm';
import LeaveAdminEmployeePicker from './LeaveAdminEmployeePicker';
import LeaveDayTransition from './LeaveDayTransition';
import { useLeaveAccrualReview } from './useLeaveAccrualReview';

const LeaveAccrualReview = ({
  client,
  employees = [],
  leaveTypes,
}: {
  client: GraphQLClient;
  employees?: { id: string; employeeCode: string; fullName: string }[];
  leaveTypes: { id: string; name: string }[];
}) => {
  const model = useLeaveAccrualReview(client);
  const {
    employeeId,
    setEmployeeId,
    leaveTypeId,
    setLeaveTypeId,
    year,
    setYear,
    saving,
    invalidateSelection,
    busy,
    load,
    error,
    message,
    preview,
  } = model;
  return (
    <Card title="Review existing accrual balance">
      <p>
        Preview an existing employee and leave type before documenting which periods are already
        included in the balance. The theoretical difference may already be included; review the
        source records.
      </p>
      <div className="space-y-2">
        <LeaveAdminEmployeePicker
          client={client}
          value={employeeId}
          initialEmployees={employees}
          disabled={saving}
          onChange={(id) => {
            invalidateSelection();
            setEmployeeId(id);
          }}
        />
        <label className="block">
          Leave type{' '}
          <select
            value={leaveTypeId}
            disabled={saving}
            onChange={(event) => {
              invalidateSelection();
              setLeaveTypeId(event.target.value);
            }}
          >
            <option value="">Choose leave type</option>
            {leaveTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          Year{' '}
          <input
            type="number"
            value={year}
            disabled={saving}
            onChange={(event) => {
              invalidateSelection();
              setYear(event.target.value);
            }}
          />
        </label>
        <Button
          type="button"
          disabled={busy || !employeeId || !leaveTypeId || !year}
          onClick={() => void load()}
        >
          Preview accrual
        </Button>
        {error ? <p role="alert">{error}</p> : null}
        {message ? <p role="status">{message}</p> : null}
        {preview && model.matchesSelection ? (
          <>
            <LeaveAccrualReviewDetails preview={preview} />
            <LeaveAccrualReviewForm model={model} preview={preview} />
            <LeaveDayTransition client={client} model={model} />
          </>
        ) : null}
      </div>
    </Card>
  );
};

export default LeaveAccrualReview;
