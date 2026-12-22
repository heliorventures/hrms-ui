// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import type { CaseData } from './fnfCaseApi';
import { useFnfCase } from './useFnfCase';

const api = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock('./fnfCaseApi', () => ({
  loadCase: api.load,
  caseForm: () => ({ values: { reason: '', legacyReason: '' }, selected: [], claims: {} }),
}));
const client = () => ({ request: vi.fn() }) as unknown as GraphQLClient;
const result = { review: { revision: 1, fingerprint: 'original' } } as unknown as CaseData;
const deferred = <T,>() => {
  let finish: ((value: T) => void) | undefined;
  const promise = new Promise<T>((resolve) => {
    finish = resolve;
  });
  return { promise, resolve: (value: T) => finish?.(value) };
};
afterEach(cleanup);
beforeEach(() => {
  api.load.mockReset();
  api.load.mockResolvedValue(result);
});

it('does not attach a previous value-date response to the current statement', async () => {
  const pending = deferred<CaseData>();
  api.load.mockReturnValueOnce(pending.promise);
  const owner = client();
  const hook = renderHook(() => useFnfCase(owner, 'separation'));
  act(() => hook.result.current.setDate('2026-12-01'));
  let loading: Promise<void> | undefined;
  act(() => {
    loading = hook.result.current.load();
  });
  act(() => hook.result.current.setDate('2026-12-02'));
  await act(async () => {
    pending.resolve(result);
    await loading;
  });
  expect(hook.result.current.data).toBeNull();
  expect(hook.result.current.dirty).toBe(true);
});

it('does not reload a former company after an in-flight financial command completes', async () => {
  const pending = deferred<unknown>();
  const hook = renderHook(({ owner }) => useFnfCase(owner, 'separation'), {
    initialProps: { owner: client() },
  });
  act(() => hook.result.current.setDate('2026-12-01'));
  let saving: Promise<void> | undefined;
  act(() => {
    saving = hook.result.current.run(() => pending.promise);
  });
  hook.rerender({ owner: client() });
  await act(async () => {
    pending.resolve(undefined);
    await saving;
  });
  expect(api.load).not.toHaveBeenCalled();
  expect(hook.result.current.data).toBeNull();
});

it('starts one command when submission is repeated before React renders busy state', async () => {
  const pending = deferred<unknown>();
  const owner = client();
  const hook = renderHook(() => useFnfCase(owner, 'separation'));
  const work = vi.fn().mockReturnValue(pending.promise);
  let first: Promise<void> | undefined;
  let second: Promise<void> | undefined;
  act(() => {
    first = hook.result.current.run(work);
    second = hook.result.current.run(work);
  });
  expect(work).toHaveBeenCalledOnce();
  await act(async () => {
    pending.resolve(undefined);
    await Promise.all([first, second]);
  });
});
