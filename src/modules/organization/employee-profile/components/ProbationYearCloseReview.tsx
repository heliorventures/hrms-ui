import type { GraphQLClient } from 'graphql-request';
import { useEffect, useState } from 'react';

import HISTORY from '../../../../api/documents/leavePolicyHistory.graphql?raw';
import TYPES from '../../../../api/documents/probationLeaveTypes.graphql?raw';
import REVIEW_PERIOD from '../../../../api/documents/reviewLeavePeriodPolicy.graphql?raw';
import REVIEW from '../../../../api/documents/reviewLeaveYearClose.graphql?raw';
import { useAuth } from '../../../../contexts/AuthContext';
import { graphQlUserMessage } from '../../../../utils/graphqlUserMessage';

type Version = {
  id: string;
  effectiveFrom: string;
  mode: string;
  rate: string;
  expiryMode: string;
};
const useYearCloseReview = (client: GraphQLClient, employeeId: string, allowed: boolean) => {
  const [types, setTypes] = useState<{ id: string; name: string }[]>([]);
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [versions, setVersions] = useState<Version[]>([]);
  const [year, setYear] = useState('');
  const [openingCarry, setOpeningCarry] = useState('');
  const [used, setUsed] = useState('');
  const [reserved, setReserved] = useState('');
  const [encashed, setEncashed] = useState('');
  const [reason, setReason] = useState('');
  const [period, setPeriod] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!allowed) return;
    let active = true;
    void client
      .request<{ leaveTypes: { id: string; name: string }[] }>(TYPES)
      .then((r) => {
        if (active) setTypes(r.leaveTypes);
      })
      .catch((err: unknown) => {
        if (active) setError(graphQlUserMessage(err));
      });
    return () => {
      active = false;
    };
  }, [allowed, client]);
  useEffect(() => {
    setVersions([]);
    if (!allowed || !leaveTypeId) return;
    let active = true;
    void client
      .request<{ leavePolicyHistory: Version[] }>(HISTORY, { leaveTypeId })
      .then((r) => {
        if (active) setVersions(r.leavePolicyHistory);
      })
      .catch((err: unknown) => {
        if (active) setError(graphQlUserMessage(err));
      });
    return () => {
      active = false;
    };
  }, [allowed, client, leaveTypeId]);
  const version = [...versions]
    .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))
    .find((v) => /^\d{4}$/.test(year) && v.effectiveFrom <= `${year}-12-31`);
  const submit = async () => {
    if (!version) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await client.request(REVIEW, {
        employeeId,
        leaveTypeId,
        year: Number(year),
        policyVersionId: version.id,
        openingCarry,
        used,
        reserved,
        encashed,
        reason: reason.trim(),
      });
      setMessage('Year-end review recorded. Retry the leave release from probation review.');
    } catch (err: unknown) {
      setError(graphQlUserMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const reviewPeriod = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await client.request(REVIEW_PERIOD, {
        employeeId,
        leaveTypeId,
        period: `${period}-01`,
        reason: reason.trim(),
      });
      setMessage('Period policy review recorded. Retry the leave release from probation review.');
    } catch (err: unknown) {
      setError(graphQlUserMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return {
    types,
    leaveTypeId,
    setLeaveTypeId,
    year,
    setYear,
    openingCarry,
    setOpeningCarry,
    used,
    setUsed,
    reserved,
    setReserved,
    encashed,
    setEncashed,
    reason,
    setReason,
    period,
    setPeriod,
    error,
    message,
    busy,
    version,
    submit,
    reviewPeriod,
  };
};

type YearCloseReview = ReturnType<typeof useYearCloseReview>;

const yearReviewDisabled = (review: YearCloseReview) =>
  review.busy ||
  !review.version ||
  !review.openingCarry.trim() ||
  !review.used.trim() ||
  !review.reserved.trim() ||
  !review.encashed.trim() ||
  !review.reason.trim();

const periodReviewDisabled = (review: YearCloseReview) =>
  review.busy || !review.leaveTypeId || !review.period || !review.reason.trim();

export const ProbationYearCloseReview = ({
  client,
  employeeId,
}: {
  client: GraphQLClient;
  employeeId: string;
}) => {
  const { can } = useAuth();
  const allowed = can('leave:manage');
  const review = useYearCloseReview(client, employeeId, allowed);
  const {
    types,
    leaveTypeId,
    setLeaveTypeId,
    year,
    setYear,
    openingCarry,
    setOpeningCarry,
    used,
    setUsed,
    reserved,
    setReserved,
    encashed,
    setEncashed,
    reason,
    setReason,
    period,
    setPeriod,
    error,
    message,
    version,
    submit,
    reviewPeriod,
  } = review;
  if (!allowed) return null;
  return (
    <details>
      <summary>Review historical leave close</summary>
      <p>
        Use documented year-end amounts; current balances do not establish past usage or
        reservations.
      </p>
      {error ? <p role="alert">{error}</p> : null}
      {message ? <p role="status">{message}</p> : null}
      <label>
        Leave type{' '}
        <select value={leaveTypeId} onChange={(e) => setLeaveTypeId(e.target.value)}>
          <option value="">Select</option>
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Year <input inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} />
      </label>
      <p>
        Year-end policy:{' '}
        {version
          ? `${version.effectiveFrom}, ${version.mode} ${version.rate}, ${version.expiryMode.replace(/_/g, ' ')}`
          : 'No reviewed version'}
      </p>
      <label>
        Opening carry{' '}
        <input value={openingCarry} onChange={(e) => setOpeningCarry(e.target.value)} />
      </label>
      <label>
        Used days <input value={used} onChange={(e) => setUsed(e.target.value)} />
      </label>
      <label>
        Reserved days <input value={reserved} onChange={(e) => setReserved(e.target.value)} />
      </label>
      <label>
        Encashed days <input value={encashed} onChange={(e) => setEncashed(e.target.value)} />
      </label>
      <label>
        Review reason <input value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <button type="button" disabled={yearReviewDisabled(review)} onClick={() => void submit()}>
        Record year-end review
      </button>
      <p>
        For an existing period without policy attribution, review its documented policy before
        release.
      </p>
      <label>
        Existing period{' '}
        <input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
      </label>
      <button
        type="button"
        disabled={periodReviewDisabled(review)}
        onClick={() => void reviewPeriod()}
      >
        Record period policy review
      </button>
    </details>
  );
};
