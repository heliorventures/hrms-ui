import type { SessionPolicyUpdate, SessionPolicyValues } from '../../../auth/sessionPolicyClient';

export interface SessionPolicyForm {
  absoluteHours: string;
  idleMinutes: string;
  accessMinutes: string;
  reason: string;
}

export function policyForm(policy: SessionPolicyValues): SessionPolicyForm {
  return {
    absoluteHours: String(policy.absoluteTtlSeconds / 3600),
    idleMinutes: policy.idleTtlSeconds === null ? '' : String(policy.idleTtlSeconds / 60),
    accessMinutes: String(policy.accessTtlSeconds / 60),
    reason: '',
  };
}

function wholeSeconds(value: string, scale: number): number {
  const seconds = Number(value) * scale;
  const rounded = Math.round(seconds);
  // Display-unit conversions can introduce a few floating-point ULPs. Normalize
  // only that precision loss; fractional-second inputs remain invalid.
  const tolerance = Number.EPSILON * Math.max(1, Math.abs(seconds)) * 4;
  return Math.abs(seconds - rounded) <= tolerance ? rounded : Number.NaN;
}

function boundedDuration(value: string, scale: number, min: number, max: number): boolean {
  const seconds = wholeSeconds(value, scale);
  return value.trim() !== '' && Number.isFinite(seconds) && seconds >= min && seconds <= max;
}

export function validateSessionPolicyForm(form: SessionPolicyForm): string | null {
  const absolute = wholeSeconds(form.absoluteHours, 3600);
  if (!boundedDuration(form.absoluteHours, 3600, 60, 432000))
    return 'Absolute duration must be between one minute and 120 hours (five days).';
  if (!boundedDuration(form.accessMinutes, 60, 1, Math.min(3600, absolute)))
    return 'Access duration must be positive, no more than 60 minutes, and no longer than the session.';
  if (form.idleMinutes.trim() !== '' && !boundedDuration(form.idleMinutes, 60, 60, absolute))
    return 'Idle duration must be at least one minute and no longer than the absolute duration.';
  const reason = form.reason.trim();
  if (!reason || reason.length > 1000 || /\p{Cc}/u.test(reason))
    return 'Enter a plain-text reason of 1 to 1000 characters.';
  return null;
}

export function policyUpdate(
  form: SessionPolicyForm,
  version: number,
  requestId: string
): SessionPolicyUpdate {
  return {
    expectedVersion: version,
    requestId,
    reason: form.reason.trim(),
    absoluteTtlSeconds: wholeSeconds(form.absoluteHours, 3600),
    idleTtlSeconds: form.idleMinutes.trim() === '' ? null : wholeSeconds(form.idleMinutes, 60),
    accessTtlSeconds: wholeSeconds(form.accessMinutes, 60),
  };
}
