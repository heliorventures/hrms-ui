import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  coordinateClientRefresh,
  createClientRefreshCoordinator,
} from './clientRefreshCoordinator';

afterEach(() => vi.unstubAllGlobals());

describe('client refresh coordination', () => {
  it('single-flights simultaneous refreshes in a tab', async () => {
    let calls = 0;
    let finish: (() => void) | undefined;
    const pending = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const action = async () => {
      calls += 1;
      await pending;
      return null;
    };
    const a = coordinateClientRefresh('tenant-one', action);
    const b = coordinateClientRefresh('tenant-one', action);
    finish?.();
    await Promise.all([a, b]);
    expect(calls).toBe(1);
  });

  it('keeps different tenants independent', async () => {
    let calls = 0;
    await Promise.all(
      ['a', 'b'].map((tenant) =>
        coordinateClientRefresh(tenant, () => {
          calls += 1;
          return Promise.resolve(null);
        })
      )
    );
    expect(calls).toBe(2);
  });

  it('reads the current refresh only after a shared browser lock is acquired', async () => {
    let queue = Promise.resolve();
    vi.stubGlobal('navigator', {
      locks: {
        request: (_name: string, action: () => Promise<null>) => {
          const next = queue.then(action);
          queue = next.then(() => undefined);
          return next;
        },
      },
    });
    const tabA = createClientRefreshCoordinator();
    const tabB = createClientRefreshCoordinator();
    let stored = 'original';
    const seen: string[] = [];
    const action = async () => {
      seen.push(stored);
      await Promise.resolve();
      stored = 'replacement';
      return null;
    };
    await Promise.all([tabA('tenant', action), tabB('tenant', action)]);
    expect(seen).toEqual(['original', 'replacement']);
  });
});
