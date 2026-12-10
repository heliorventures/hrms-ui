import { useEffect } from 'react';

const REFRESH_MS = 60_000;
const BROWSER_EVENT_COALESCE_MS = 250;

/** Keep background tabs idle and merge browser events that describe one return. */
export function useVisibleNotificationPolling(enabled: boolean, refresh: () => Promise<void>) {
  useEffect(() => {
    if (!enabled) return undefined;
    let interval: number | undefined;
    let scheduled: number | undefined;
    let lastAutomaticRefresh = Number.NEGATIVE_INFINITY;
    const stop = () => {
      window.clearInterval(interval);
      window.clearTimeout(scheduled);
      interval = undefined;
      scheduled = undefined;
    };
    const run = () => {
      window.clearTimeout(scheduled);
      scheduled = undefined;
      lastAutomaticRefresh = Date.now();
      void refresh();
    };
    const schedule = () => {
      if (
        document.visibilityState !== 'visible' ||
        scheduled !== undefined ||
        Date.now() - lastAutomaticRefresh < BROWSER_EVENT_COALESCE_MS
      )
        return;
      scheduled = window.setTimeout(run, 0);
    };
    const start = () => {
      if (document.visibilityState !== 'visible') return;
      interval ??= window.setInterval(run, REFRESH_MS);
    };
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') {
        stop();
        lastAutomaticRefresh = Number.NEGATIVE_INFINITY;
        return;
      }
      start();
      schedule();
    };
    start();
    if (document.visibilityState === 'visible') run();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', schedule);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', schedule);
    };
  }, [enabled, refresh]);
}
