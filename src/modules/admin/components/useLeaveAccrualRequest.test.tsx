// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

import type { Preview } from './leaveAccrualReviewTypes';
import { useLeaveAccrualRequest } from './useLeaveAccrualRequest';

const auth = vi.hoisted(() => ({ clientSession: {} }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));
afterEach(cleanup);

it('does not let a prior session save clear the current session saving state', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const view = renderHook(() => {
    const [, setPreview] = useState<Preview | null>(null);
    const [, setAcknowledged] = useState(false);
    return useLeaveAccrualRequest(client, setPreview, setAcknowledged);
  });
  let finishOld!: () => void;
  let finishNew!: () => void;
  const old = new Promise<void>((resolve) => {
    finishOld = resolve;
  });
  const current = new Promise<void>((resolve) => {
    finishNew = resolve;
  });
  let oldRun!: Promise<void>;
  let newRun!: Promise<void>;
  act(() => {
    oldRun = view.result.current.run(
      () => old,
      () => {},
      true
    );
  });
  expect(view.result.current.saving).toBe(true);
  auth.clientSession = {};
  view.rerender();
  act(() => {
    newRun = view.result.current.run(
      () => current,
      () => {},
      true
    );
  });
  await act(async () => {
    finishOld();
    await oldRun;
  });
  expect(view.result.current.saving).toBe(true);
  await act(async () => {
    finishNew();
    await newRun;
  });
  expect(view.result.current.saving).toBe(false);
});
