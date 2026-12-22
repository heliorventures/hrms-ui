import type { GraphQLClient } from 'graphql-request';
import { useEffect, useRef, useState } from 'react';

import {
  PayrollLiabilityPolicyDocument,
  SavePayrollLiabilityPolicyDocument,
} from '../../../api/graphql/graphql';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

type Policy = {
  revision: number;
  effective_from: string;
  protected_salary_minor: number;
  recovery_basis_points: number;
  recovery_order: string;
  cutoff_days: number;
  policy_reference: string;
  legal_reference: string;
  reason: string;
};
type PolicyState = {
  effective: Policy | null;
  latestRevision: number;
  scheduled: Policy[];
};
const initial = {
  effective: '',
  protectedAmount: '',
  percent: '',
  days: '',
  order: 'LWP_THEN_LOANS',
  policyRef: '',
  legalRef: '',
  reason: '',
};
const input = (form: typeof initial, revision: number) => {
  if (
    !/^\d+(\.\d{1,2})?$/.test(form.protectedAmount) ||
    form.protectedAmount.length > 18 ||
    !/^\d+(\.\d{1,2})?$/.test(form.percent) ||
    !/^\d+$/.test(form.days)
  )
    throw new Error('Enter exact protected salary, percentage and cutoff days.');
  const [whole, fraction = ''] = form.protectedAmount.split('.');
  const minor = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (minor > 100_000_000_000_000n)
    throw new Error('Protected salary exceeds the supported range.');
  return {
    expectedRevision: revision,
    input: {
      revision: revision + 1,
      effective_from: form.effective,
      protected_salary_minor: Number(minor),
      recovery_basis_points: Math.round(Number(form.percent) * 100),
      recovery_order: form.order,
      cutoff_days: Number(form.days),
      policy_reference: form.policyRef,
      legal_reference: form.legalRef,
      reason: form.reason,
    },
  };
};
export const usePayrollLiabilityPolicy = (client: GraphQLClient, canConfigure: boolean) => {
  const [policyState, setPolicyState] = useState<PolicyState | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(initial);
  const generation = useRef(0);
  const change = (key: keyof typeof initial, value: string) =>
    setForm((prior) => ({ ...prior, [key]: value }));
  useEffect(() => {
    const currentGeneration = ++generation.current;
    setPolicyState(null);
    setBusy(false);
    if (!canConfigure) return;
    void client
      .request<{ payrollLiabilityPolicy: PolicyState }>(PayrollLiabilityPolicyDocument)
      .then(
        (value) => {
          if (generation.current === currentGeneration)
            setPolicyState(value.payrollLiabilityPolicy);
        },
        (cause: unknown) => {
          if (generation.current === currentGeneration) setMessage(graphQlUserMessage(cause));
        }
      );
    return () => {
      generation.current += 1;
    };
  }, [client, canConfigure]);
  const save = async () => {
    if (!canConfigure || !policyState) return;
    const currentGeneration = generation.current;
    setBusy(true);
    setMessage('');
    try {
      await client.request<{ savePayrollLiabilityPolicy: Policy }>(
        SavePayrollLiabilityPolicyDocument,
        input(form, policyState.latestRevision)
      );
      if (generation.current !== currentGeneration) return;
      // The saved revision may be future-dated; the server determines what is effective today.
      setPolicyState(null);
      try {
        const refreshed = await client.request<{ payrollLiabilityPolicy: PolicyState }>(
          PayrollLiabilityPolicyDocument
        );
        if (generation.current !== currentGeneration) return;
        setPolicyState(refreshed.payrollLiabilityPolicy);
      } catch {
        if (generation.current !== currentGeneration) return;
        setMessage(
          'Recovery policy revision saved, but its current state could not be reloaded. Reload this page before editing again.'
        );
        return;
      }
      setMessage('Recovery policy revision saved. Affected drafts need recalculation.');
    } catch (cause) {
      if (generation.current === currentGeneration) setMessage(graphQlUserMessage(cause));
    } finally {
      if (generation.current === currentGeneration) setBusy(false);
    }
  };
  return {
    current: policyState?.effective ?? null,
    scheduled: policyState?.scheduled ?? [],
    ready: policyState !== null,
    message,
    busy,
    form,
    change,
    save,
  };
};
