import type { TokenPair } from './authClient';

export function createClientRefreshCoordinator() {
  const inFlight = new Map<string, Promise<TokenPair | null>>();
  return (tenantId: string, action: () => Promise<TokenPair | null>): Promise<TokenPair | null> => {
    const key = tenantId.toLowerCase();
    const existing = inFlight.get(key);
    if (existing) return existing;
    const locks = typeof navigator !== 'undefined' && 'locks' in navigator ? navigator.locks : null;
    const attempt = Promise.resolve().then(async () =>
      locks ? await locks.request(`kabipay:client-refresh:${key}`, action) : await action()
    );
    const pending = attempt.finally(() => {
      if (inFlight.get(key) === pending) inFlight.delete(key);
    });
    inFlight.set(key, pending);
    return pending;
  };
}

export const coordinateClientRefresh = createClientRefreshCoordinator();
