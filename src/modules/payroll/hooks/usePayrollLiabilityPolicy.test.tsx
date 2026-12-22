// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { expect, it, vi } from 'vitest';

import { SavePayrollLiabilityPolicyDocument } from '../../../api/graphql/graphql';

import { usePayrollLiabilityPolicy } from './usePayrollLiabilityPolicy';

it('uses the latest scheduled revision for concurrency while retaining today’s effective policy', async () => {
  const effective = {
    revision: 1,
    effective_from: '2026-01-01',
    protected_salary_minor: 1000,
    recovery_basis_points: 5000,
    recovery_order: 'LWP_THEN_LOANS',
    cutoff_days: 30,
    policy_reference: 'Current policy',
    legal_reference: 'Reviewed legal basis',
    reason: 'Current policy approved',
  };
  const scheduled = { ...effective, revision: 2, effective_from: '2027-01-01' };
  const request = vi
    .fn()
    .mockResolvedValueOnce({
      payrollLiabilityPolicy: { effective, latestRevision: 2, scheduled: [scheduled] },
    })
    .mockResolvedValueOnce({ savePayrollLiabilityPolicy: { ...scheduled, revision: 3 } })
    .mockResolvedValueOnce({
      payrollLiabilityPolicy: { effective, latestRevision: 3, scheduled: [scheduled] },
    });
  const client = new GraphQLClient('https://example.invalid');
  Object.defineProperty(client, 'request', { value: request });
  const { result } = renderHook(() => usePayrollLiabilityPolicy(client, true));
  await waitFor(() => expect(result.current.current).toEqual(effective));
  act(() => {
    result.current.change('effective', '2027-02-01');
    result.current.change('protectedAmount', '10');
    result.current.change('percent', '50');
    result.current.change('days', '30');
    result.current.change('policyRef', 'Reviewed policy');
    result.current.change('legalRef', 'Reviewed legal basis');
    result.current.change('reason', 'Reviewed update');
  });
  await act(async () => result.current.save());
  expect(request).toHaveBeenCalledWith(
    SavePayrollLiabilityPolicyDocument,
    expect.objectContaining({
      expectedRevision: 2,
      input: expect.objectContaining({ revision: 3 }) as unknown,
    })
  );
});

it('uses the scheduled revision when no policy is effective today', async () => {
  const scheduled = {
    revision: 1,
    effective_from: '2027-01-01',
    protected_salary_minor: 1000,
    recovery_basis_points: 5000,
    recovery_order: 'LWP_THEN_LOANS',
    cutoff_days: 30,
    policy_reference: 'Scheduled policy',
    legal_reference: 'Reviewed legal basis',
    reason: 'Scheduled policy approved',
  };
  const request = vi
    .fn()
    .mockResolvedValueOnce({
      payrollLiabilityPolicy: { effective: null, latestRevision: 1, scheduled: [scheduled] },
    })
    .mockResolvedValueOnce({ savePayrollLiabilityPolicy: { ...scheduled, revision: 2 } })
    .mockResolvedValueOnce({
      payrollLiabilityPolicy: { effective: null, latestRevision: 2, scheduled: [scheduled] },
    });
  const client = new GraphQLClient('https://example.invalid');
  Object.defineProperty(client, 'request', { value: request });
  const { result } = renderHook(() => usePayrollLiabilityPolicy(client, true));
  await waitFor(() => expect(result.current.ready).toBe(true));
  expect(result.current.current).toBeNull();
  expect(result.current.scheduled).toEqual([scheduled]);
  act(() => {
    result.current.change('effective', '2027-02-01');
    result.current.change('protectedAmount', '10');
    result.current.change('percent', '50');
    result.current.change('days', '30');
    result.current.change('policyRef', 'Reviewed policy');
    result.current.change('legalRef', 'Reviewed legal basis');
    result.current.change('reason', 'Reviewed update');
  });
  await act(async () => result.current.save());
  expect(request).toHaveBeenCalledWith(
    SavePayrollLiabilityPolicyDocument,
    expect.objectContaining({
      expectedRevision: 1,
      input: expect.objectContaining({ revision: 2 }) as unknown,
    })
  );
});
