import { LeavePolicyCorrectionReview } from './LeavePolicyCorrectionReview';
import { useLeavePolicyHistory } from './useLeavePolicyHistory';

export const LeavePolicyHistory = (props: { policyId: string; leaveTypeId: string }) => {
  const {
    client,
    versions,
    effectiveFrom,
    setEffectiveFrom,
    expiryMode,
    setExpiryMode,
    reason,
    setReason,
    error,
    busy,
    save,
  } = useLeavePolicyHistory(props);
  return (
    <details>
      <summary>Reviewed policy history</summary>
      <p>
        This records the policy and leave type settings currently saved, including the carry limit.
        Verify those settings against the historical record before choosing an effective date.
        Existing unmapped periods need separate review.
      </p>
      {error ? <p role="alert">{error}</p> : null}
      {versions.length ? (
        <ul>
          {versions.map((v) => (
            <li key={v.id}>
              {v.effectiveFrom}: {v.mode} {v.rate} days, {v.expiryMode.replace(/_/g, ' ')} —{' '}
              {v.reason}
            </li>
          ))}
        </ul>
      ) : (
        <p>No reviewed versions.</p>
      )}
      <label>
        Effective date{' '}
        <input
          type="date"
          value={effectiveFrom}
          onChange={(event) => setEffectiveFrom(event.target.value)}
        />
      </label>
      <label>
        Confirmation expiry{' '}
        <select value={expiryMode} onChange={(event) => setExpiryMode(event.target.value)}>
          <option value="STANDARD">Policy-limited carry and expiry</option>
          <option value="CONFIRMATION_DELAYED">Protect until confirmation</option>
        </select>
      </label>
      <label>
        Review reason <input value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <button
        type="button"
        disabled={busy || !effectiveFrom || !reason.trim()}
        onClick={() => void save()}
      >
        Record policy version
      </button>
      <LeavePolicyCorrectionReview client={client} versions={versions} />
    </details>
  );
};
