import { useCallback, useEffect, useRef, useState } from 'react';

import { AuthError } from '../../../auth/authClient';
import {
  readSessionPolicy,
  updateSessionPolicy,
  type SessionPolicyView,
} from '../../../auth/sessionPolicyClient';

import {
  policyForm,
  policyUpdate,
  validateSessionPolicyForm,
  type SessionPolicyForm,
} from './sessionPolicyModel';

function saveFailureMessage(failure: unknown): string {
  return failure instanceof AuthError && failure.status === 409
    ? 'Policy changed or request conflicted. Reload and review before saving again.'
    : 'Could not save session policy. Try again; the same unchanged request is safe to retry.';
}

function acceptedPolicyMessage(view: SessionPolicyView): string {
  const accepted = view.acceptedRevision?.version ?? view.version;
  return accepted === view.version
    ? `Session policy saved as version ${accepted}. New logins use this version.`
    : `Request was accepted as policy version ${accepted}. Current policy is version ${view.version}; new logins use the current policy.`;
}

export function useSessionPolicy() {
  const [view, setView] = useState<SessionPolicyView | null>(null);
  const [form, setForm] = useState<SessionPolicyForm>({
    absoluteHours: '120',
    idleMinutes: '',
    accessMinutes: '60',
    reason: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const epoch = useRef(0);
  const pending = useRef<{ fingerprint: string; requestId: string } | null>(null);
  const reload = useCallback(async () => {
    const request = ++epoch.current;
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const next = await readSessionPolicy();
      if (request !== epoch.current) return;
      setView(next);
      setForm(policyForm(next));
      pending.current = null;
    } catch {
      if (request === epoch.current) setError('Could not load session policy. Try Reload.');
    } finally {
      if (request === epoch.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    void reload();
    return () => {
      epoch.current += 1;
    };
  }, [reload]);
  const change = (field: keyof SessionPolicyForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setInfo(null);
  };
  const save = async () => {
    if (!view || saving) return;
    const invalid = validateSessionPolicyForm(form);
    setError(invalid);
    setInfo(null);
    if (invalid) return;
    const payload = policyUpdate(form, view.version, '');
    const fingerprint = JSON.stringify(payload);
    if (pending.current?.fingerprint !== fingerprint)
      pending.current = { fingerprint, requestId: crypto.randomUUID() };
    payload.requestId = pending.current.requestId;
    const request = epoch.current;
    setSaving(true);
    try {
      const next = await updateSessionPolicy(payload);
      if (request !== epoch.current) return;
      setView(next);
      setForm(policyForm(next));
      pending.current = null;
      setInfo(acceptedPolicyMessage(next));
    } catch (failure) {
      if (request !== epoch.current) return;
      setError(saveFailureMessage(failure));
    } finally {
      if (request === epoch.current) setSaving(false);
    }
  };
  return { view, form, loading, saving, error, info, reload, change, save };
}
