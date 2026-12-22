import { useLayoutEffect, useMemo } from 'react';

/** Late work may update UI only while its original owner and mount are current. */
export const useAsyncScope = (owner: unknown, enabled = true) => {
  const state = useMemo(
    () => ({ owner, enabled, epoch: 0, active: false, pending: false }),
    [owner, enabled]
  );
  useLayoutEffect(() => {
    state.epoch += 1;
    state.active = enabled;
    state.pending = false;
    return () => {
      state.active = false;
    };
  }, [enabled, state]);
  return useMemo(() => {
    const capture = () => {
      const { epoch } = state;
      return () => state.active && state.epoch === epoch;
    };
    const begin = () => {
      if (!state.active || state.pending) return;
      state.pending = true;
      const isCurrent = capture();
      return {
        isCurrent,
        release: () => {
          if (isCurrent()) state.pending = false;
        },
      };
    };
    return { capture, begin, isPending: () => state.pending };
  }, [state]);
};
