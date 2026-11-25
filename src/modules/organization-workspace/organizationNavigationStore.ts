type MetadataAuthority = { canManage: boolean; canDelegate: boolean };
let owner: string | null = null;
let available = false;
const listeners = new Set<() => void>();

/** Discovery only. Every page/query/action still checks current server authority. */
export function publishOrganizationNavigation(
  key: string,
  workspaces: readonly MetadataAuthority[]
) {
  const next = workspaces.some((item) => item.canManage || item.canDelegate);
  if (owner === key && available === next) return;
  owner = key;
  available = next;
  for (const listener of listeners) listener();
}

export function readOrganizationNavigation(key: string): boolean {
  return owner === key && available;
}

export function subscribeOrganizationNavigation(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
