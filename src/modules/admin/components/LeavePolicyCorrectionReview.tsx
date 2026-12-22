import type { GraphQLClient } from 'graphql-request';

import { usePolicyCorrectionReview, type Version } from './usePolicyCorrectionReview';

export const LeavePolicyCorrectionReview = (props: {
  client: GraphQLClient;
  versions: Version[];
}) => {
  const { versions } = props;
  const {
    originalVersionId,
    setOriginalVersionId,
    rate,
    setRate,
    carryEnabled,
    setCarryEnabled,
    maxCarryDays,
    setMaxCarryDays,
    expiryMode,
    setExpiryMode,
    reason,
    setReason,
    busy,
    error,
    message,
    selected,
    save,
  } = usePolicyCorrectionReview(props);
  return (
    <details>
      <summary>Correct a reviewed policy version</summary>
      <p>
        Enter the documented replacement values. Employee balances change only after a separate
        review of each employee’s complete history.
      </p>
      {error ? <p role="alert">{error}</p> : null}
      {message ? <p role="status">{message}</p> : null}
      <label>
        Original policy version{' '}
        <select value={originalVersionId} onChange={(e) => setOriginalVersionId(e.target.value)}>
          <option value="">Select</option>
          {versions.map((version) => (
            <option key={version.id} value={version.id}>
              {version.effectiveFrom}: {version.mode}
            </option>
          ))}
        </select>
      </label>
      <label>
        Corrected entitlement rate <input value={rate} onChange={(e) => setRate(e.target.value)} />
      </label>
      <label>
        Allow policy carry{' '}
        <input
          type="checkbox"
          checked={carryEnabled}
          onChange={(e) => setCarryEnabled(e.target.checked)}
        />
      </label>
      <label>
        Corrected carry limit in days{' '}
        <input value={maxCarryDays} onChange={(e) => setMaxCarryDays(e.target.value)} />
      </label>
      <p>A blank carry limit allows all surviving days when carry is enabled.</p>
      <label>
        Corrected confirmation expiry{' '}
        <select value={expiryMode} onChange={(e) => setExpiryMode(e.target.value)}>
          <option value="STANDARD">Policy-limited carry and expiry</option>
          <option value="CONFIRMATION_DELAYED">Protect until confirmation</option>
        </select>
      </label>
      <label>
        Policy correction reason{' '}
        <input value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <button
        type="button"
        disabled={busy || !selected || !rate.trim() || !reason.trim()}
        onClick={() => void save()}
      >
        Record reviewed policy correction
      </button>
    </details>
  );
};
