// @vitest-environment jsdom

import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useNotificationDropdownData } from './useNotificationDropdownData';

const mocks = vi.hoisted(() => ({ client: { request: vi.fn() } }));
vi.mock('../../hooks/useGraphClient', () => ({ useGraphClient: () => mocks.client }));

function visibility(value: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(value);
  void act(() => document.dispatchEvent(new Event('visibilitychange')));
}

async function tick(ms = 0) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function pendingCount() {
  let resolve!: (value: { unreadNotificationCount: number }) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<{ unreadNotificationCount: number }>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  mocks.client = { request: vi.fn().mockResolvedValue({ unreadNotificationCount: 3 }) };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('notification count polling', () => {
  it('coalesces nearby browser tasks after fast responses while allowing later focus and new returns', async () => {
    const { result } = renderHook(() =>
      useNotificationDropdownData({ isAuthenticated: true, isOpen: false })
    );
    await tick();
    void act(() => window.dispatchEvent(new Event('focus')));
    await tick();
    expect(mocks.client.request).toHaveBeenCalledTimes(1);
    await tick(250);
    void act(() => window.dispatchEvent(new Event('focus')));
    await tick();
    expect(mocks.client.request).toHaveBeenCalledTimes(2);
    visibility('hidden');
    visibility('visible');
    await tick();
    expect(mocks.client.request).toHaveBeenCalledTimes(3);
    void act(() => window.dispatchEvent(new Event('focus')));
    await tick();
    expect(mocks.client.request).toHaveBeenCalledTimes(3);
    await act(async () => result.current.refreshCount());
    expect(mocks.client.request).toHaveBeenCalledTimes(4);
    await tick(60_000);
    expect(mocks.client.request).toHaveBeenCalledTimes(5);
    void act(() => window.dispatchEvent(new Event('focus')));
    await tick();
    expect(mocks.client.request).toHaveBeenCalledTimes(5);
  });
});

describe('notification count request lifecycle', () => {
  it('keeps an in-flight count single across hidden and visible transitions', async () => {
    const pending = pendingCount();
    mocks.client.request.mockReturnValueOnce(pending.promise);
    const { result } = renderHook(() =>
      useNotificationDropdownData({ isAuthenticated: true, isOpen: false })
    );
    visibility('hidden');
    await tick(180_000);
    visibility('visible');
    await tick();
    expect(mocks.client.request).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.resolve({ unreadNotificationCount: 8 });
      await Promise.resolve();
    });
    expect(result.current.unreadCount).toBe(8);
    await tick(60_000);
    expect(mocks.client.request).toHaveBeenCalledTimes(2);
  });

  it('does not let old client completion release the new client single-flight lock', async () => {
    const old = pendingCount();
    const next = pendingCount();
    mocks.client.request.mockReturnValueOnce(old.promise);
    const view = renderHook(() =>
      useNotificationDropdownData({ isAuthenticated: true, isOpen: false })
    );
    mocks.client = { request: vi.fn().mockReturnValue(next.promise) };
    view.rerender();
    await act(async () => {
      old.reject(new Error('old tenant unavailable'));
      await Promise.resolve();
    });
    void act(() => window.dispatchEvent(new Event('focus')));
    await tick(60_000);
    expect(mocks.client.request).toHaveBeenCalledTimes(1);
    expect(view.result.current.countError).toBeNull();
    view.unmount();
    await act(async () => {
      next.resolve({ unreadNotificationCount: 9 });
      await Promise.resolve();
    });
    await tick(60_000);
    expect(mocks.client.request).toHaveBeenCalledTimes(1);
  });

  it('waits for visibility on hidden mount and refreshes once on return and focus', async () => {
    visibility('hidden');
    renderHook(() => useNotificationDropdownData({ isAuthenticated: true, isOpen: false }));
    await tick(180_000);
    expect(mocks.client.request).not.toHaveBeenCalled();
    visibility('visible');
    void act(() => window.dispatchEvent(new Event('focus')));
    await tick();
    expect(mocks.client.request).toHaveBeenCalledTimes(1);
    await tick(59_999);
    expect(mocks.client.request).toHaveBeenCalledTimes(1);
    await tick(1);
    expect(mocks.client.request).toHaveBeenCalledTimes(2);
    visibility('hidden');
    await tick(180_000);
    expect(mocks.client.request).toHaveBeenCalledTimes(2);
  });

  it('coalesces interval, focus and manual refresh while pending and recovers after errors', async () => {
    const pending = pendingCount();
    mocks.client.request.mockReturnValueOnce(pending.promise);
    const { result } = renderHook(() =>
      useNotificationDropdownData({ isAuthenticated: true, isOpen: false })
    );
    await tick(120_000);
    void act(() => {
      window.dispatchEvent(new Event('focus'));
      void result.current.refreshCount();
    });
    await tick();
    expect(mocks.client.request).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.reject(new Error('unavailable'));
      await Promise.resolve();
    });
    expect(result.current.countError).toBeTruthy();
    await tick(60_000);
    expect(mocks.client.request).toHaveBeenCalledTimes(2);
    expect(result.current.countError).toBeNull();
    expect(result.current.unreadCount).toBe(3);
  });

  it('isolates pending responses on auth/client changes and removes timers on unmount', async () => {
    const old = pendingCount();
    mocks.client.request.mockReturnValueOnce(old.promise);
    const view = renderHook(
      ({ auth }) => useNotificationDropdownData({ isAuthenticated: auth, isOpen: false }),
      { initialProps: { auth: true } }
    );
    view.rerender({ auth: false });
    await act(async () => {
      old.resolve({ unreadNotificationCount: 99 });
      await Promise.resolve();
    });
    expect(view.result.current.unreadCount).toBe(0);
    mocks.client = { request: vi.fn().mockResolvedValue({ unreadNotificationCount: 7 }) };
    view.rerender({ auth: true });
    await tick();
    expect(view.result.current.unreadCount).toBe(7);
    view.unmount();
    void act(() => window.dispatchEvent(new Event('focus')));
    visibility('visible');
    await tick(180_000);
    expect(mocks.client.request).toHaveBeenCalledTimes(1);
  });
});
