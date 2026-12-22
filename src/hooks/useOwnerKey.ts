import { useMemo } from 'react';

/** Remount a workspace when its authenticated owner changes. */
export const useOwnerKey = (owner: unknown) =>
  useMemo(() => ({ owner, key: crypto.randomUUID() }), [owner]).key;
