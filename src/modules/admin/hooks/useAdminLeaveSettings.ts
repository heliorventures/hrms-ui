import { useMemo } from 'react';

import { useDialogs } from '../../../contexts/DialogContext';
import { useActionFeedback } from '../../../hooks/useActionFeedback';
import { useGraphClient } from '../../../hooks/useGraphClient';
import { usePageTabs } from '../../../hooks/usePageTabs';
import type { LeaveSettingsTabKey } from '../leaveSettingsTypes';
import { LEAVE_SETTINGS_TABS } from '../leaveSettingsUtils';

import { useAdminLeaveBalances } from './useAdminLeaveBalances';
import { useAdminLeaveHolidays } from './useAdminLeaveHolidays';
import { useAdminLeavePolicies } from './useAdminLeavePolicies';
import { useAdminLeaveProvisioning, useAdminLeaveResource } from './useAdminLeaveResource';
import { useAdminLeaveTypes } from './useAdminLeaveTypes';

export function useAdminLeaveSettings() {
  const notifyAction = useActionFeedback();
  const client = useGraphClient('client');
  const { confirm } = useDialogs();
  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const tabs = LEAVE_SETTINGS_TABS.map((item) => ({ id: item.key, label: item.label }));
  const { tab: selectedTab, setTab } = usePageTabs(tabs);
  const tab: LeaveSettingsTabKey =
    LEAVE_SETTINGS_TABS.find((item) => item.key === selectedTab)?.key ?? 'types';
  const { data, loading, error, setError, refresh } = useAdminLeaveResource({
    client,
    currentYear,
  });
  const dependencies = { client, currentYear, confirm, notifyAction, refresh, setError };
  const provisioning = useAdminLeaveProvisioning(dependencies);
  const types = useAdminLeaveTypes(dependencies);
  const policies = useAdminLeavePolicies({ ...dependencies, data });
  const balances = useAdminLeaveBalances(dependencies);
  const holidays = useAdminLeaveHolidays({ client, confirm, currentYear, refresh, setError });
  const leaveTypeCodeById = useMemo(() => {
    const codes = new Map<string, string>();
    for (const leaveType of data?.leaveTypes ?? []) codes.set(leaveType.id, leaveType.code);
    return codes;
  }, [data?.leaveTypes]);
  return {
    client,
    currentYear,
    tab,
    setTab,
    data,
    loading,
    error,
    leaveTypeCodeById,
    refresh,
    ...provisioning,
    ...types,
    ...policies,
    ...balances,
    ...holidays,
  };
}

export type AdminLeaveSettingsModel = ReturnType<typeof useAdminLeaveSettings>;
