// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { recordClientActivity } from './authClient';
import { subscribeClientActivity } from './clientActivity';
import { setClientRefreshToken } from './tokenStore';

vi.mock('./authClient', () => ({ recordClientActivity: vi.fn().mockResolvedValue(undefined) }));

const TENANT = 'e6d4fc13-feb8-52a0-93bd-f66c795969b1';

describe('user activity reporting', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-20T12:00:00Z'));
    localStorage.clear();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    vi.mocked(recordClientActivity).mockClear();
    setClientRefreshToken(TENANT, `${TENANT}.session`);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('ignores timer, focus and synthetic input; visible trusted input reports once per throttle', async () => {
    const listener = vi.spyOn(window, 'addEventListener');
    const unsubscribe = subscribeClientActivity(TENANT);
    window.dispatchEvent(new Event('focus'));
    window.dispatchEvent(new Event('pointerdown'));
    await vi.advanceTimersByTimeAsync(20_000);
    expect(recordClientActivity).not.toHaveBeenCalled();

    const registered = listener.mock.calls.find(([name]) => name === 'pointerdown')?.[1];
    expect(typeof registered).toBe('function');
    const input = registered as EventListener;
    input({ isTrusted: true } as Event);
    await vi.waitFor(() => expect(recordClientActivity).toHaveBeenCalledTimes(1));
    await vi.advanceTimersByTimeAsync(1);
    input({ isTrusted: true } as Event);
    await Promise.resolve();
    expect(recordClientActivity).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('ignores trusted input in a hidden tab', async () => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    const listener = vi.spyOn(window, 'addEventListener');
    const unsubscribe = subscribeClientActivity(TENANT);
    const input = listener.mock.calls.find(([name]) => name === 'keydown')?.[1] as EventListener;
    input({ isTrusted: true } as Event);
    await Promise.resolve();
    expect(recordClientActivity).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('retries a rotated credential with the original interaction credential and does not throttle a failure', async () => {
    const original = `${TENANT}.session`;
    const rotated = `${TENANT}.rotated`;
    vi.mocked(recordClientActivity).mockImplementationOnce(() => {
      setClientRefreshToken(TENANT, rotated);
      return Promise.reject(new Error('rotation won'));
    });
    const listener = vi.spyOn(window, 'addEventListener');
    const unsubscribe = subscribeClientActivity(TENANT);
    const input = listener.mock.calls.find(([name]) => name === 'keydown')?.[1] as EventListener;
    input({ isTrusted: true } as Event);
    await vi.waitFor(() => expect(recordClientActivity).toHaveBeenCalledTimes(2));
    expect(recordClientActivity).toHaveBeenNthCalledWith(1, TENANT, original, original);
    expect(recordClientActivity).toHaveBeenNthCalledWith(2, TENANT, rotated, original);
    unsubscribe();
  });

  it('allows the next interaction to retry after a failed request', async () => {
    vi.mocked(recordClientActivity).mockRejectedValueOnce(new Error('offline'));
    const listener = vi.spyOn(window, 'addEventListener');
    const unsubscribe = subscribeClientActivity(TENANT);
    const input = listener.mock.calls.find(([name]) => name === 'keydown')?.[1] as EventListener;
    input({ isTrusted: true } as Event);
    await vi.advanceTimersByTimeAsync(1);
    input({ isTrusted: true } as Event);
    await vi.waitFor(() => expect(recordClientActivity).toHaveBeenCalledTimes(2));
    unsubscribe();
  });

  it('does not let a future cross-tab timestamp suppress interaction', async () => {
    localStorage.setItem(`kabipay.activity-v2.${TENANT}`, String(Date.now() + 86_400_000));
    const listener = vi.spyOn(window, 'addEventListener');
    const unsubscribe = subscribeClientActivity(TENANT);
    const input = listener.mock.calls.find(([name]) => name === 'keydown')?.[1] as EventListener;
    input({ isTrusted: true } as Event);
    await vi.waitFor(() => expect(recordClientActivity).toHaveBeenCalledOnce());
    unsubscribe();
  });

  it('shares the successful report throttle across two subscriptions', async () => {
    const listener = vi.spyOn(window, 'addEventListener');
    const unsubscribeA = subscribeClientActivity(TENANT);
    const unsubscribeB = subscribeClientActivity(TENANT);
    const handlers = listener.mock.calls
      .filter(([name]) => name === 'keydown')
      .map(([, handler]) => handler as EventListener);
    handlers[0]({ isTrusted: true } as Event);
    await vi.waitFor(() => expect(recordClientActivity).toHaveBeenCalledOnce());
    await vi.advanceTimersByTimeAsync(1);
    handlers[1]({ isTrusted: true } as Event);
    await vi.advanceTimersByTimeAsync(1);
    expect(recordClientActivity).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(10_000);
    handlers[1]({ isTrusted: true } as Event);
    await vi.waitFor(() => expect(recordClientActivity).toHaveBeenCalledTimes(2));
    unsubscribeA();
    unsubscribeB();
  });
});
