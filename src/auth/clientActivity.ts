import { recordClientActivity } from './authClient';
import { refreshTokenTenantId, sessionMatchesTenant } from './tenantSession';
import { getClientRefreshToken } from './tokenStore';

const THROTTLE_MS = 10_000;

function validRefreshToken(tenantId: string): string | null {
  const refresh = getClientRefreshToken(tenantId);
  return refresh && sessionMatchesTenant(refreshTokenTenantId(refresh), tenantId) ? refresh : null;
}

function latestActivity(key: string, localLast: number, now: number): number {
  try {
    const shared = Number(window.localStorage.getItem(key));
    if (Number.isFinite(shared) && shared <= now && shared > localLast) return shared;
  } catch {
    // The per-tab throttle still applies if shared storage is unavailable.
  }
  return localLast;
}

async function reportActivity(
  tenantId: string,
  refresh: string,
  observedRefresh: string
): Promise<boolean> {
  try {
    await recordClientActivity(tenantId, refresh, observedRefresh);
    return true;
  } catch {
    const replacement = validRefreshToken(tenantId);
    if (!replacement || replacement === refresh) return false;
    try {
      await recordClientActivity(tenantId, replacement, observedRefresh);
      return true;
    } catch {
      return false;
    }
  }
}

/** Only actual visible-tab input schedules an activity request; timers never do. */
export function subscribeClientActivity(tenantId: string): () => void {
  const key = `kabipay.activity-v2.${tenantId.toLowerCase()}`;
  let pending = false;
  let localLast = 0;
  let disposed = false;

  const send = async (observedRefresh: string) => {
    const refresh = validRefreshToken(tenantId);
    if (disposed || !refresh) return;
    const now = Date.now();
    const previous = latestActivity(key, localLast, now);
    if (previous > 0 && now - previous < THROTTLE_MS) return;
    if (!(await reportActivity(tenantId, refresh, observedRefresh))) return;
    localLast = Date.now();
    try {
      window.localStorage.setItem(key, String(localLast));
    } catch {
      // The per-tab throttle still applies if shared storage is unavailable.
    }
  };

  const onInput = (event: Event) => {
    if (!event.isTrusted || document.visibilityState !== 'visible' || pending) return;
    const refresh = validRefreshToken(tenantId);
    if (!refresh) return;
    pending = true;
    const locks = typeof navigator !== 'undefined' && 'locks' in navigator ? navigator.locks : null;
    const request = locks
      ? locks.request(
          `kabipay:activity:${tenantId.toLowerCase()}`,
          { ifAvailable: true },
          (lock) => (lock ? send(refresh) : Promise.resolve())
        )
      : send(refresh);
    void request
      .finally(() => {
        pending = false;
      })
      .catch(() => undefined);
  };

  const events = ['pointerdown', 'keydown', 'touchstart', 'wheel'] as const;
  events.forEach((name) => window.addEventListener(name, onInput, { passive: true }));
  return () => {
    disposed = true;
    events.forEach((name) => window.removeEventListener(name, onInput));
  };
}
