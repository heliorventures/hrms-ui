import { useSyncExternalStore } from 'react';

import {
  readOrganizationNavigation,
  subscribeOrganizationNavigation,
} from './organizationNavigationStore';
import { useOrganizationClient } from './useOrganizationClient';

export function useOrganizationNavigation() {
  const access = useOrganizationClient();
  return useSyncExternalStore(
    subscribeOrganizationNavigation,
    () => access.sourceReady && readOrganizationNavigation(access.ownerKey),
    () => false
  );
}
