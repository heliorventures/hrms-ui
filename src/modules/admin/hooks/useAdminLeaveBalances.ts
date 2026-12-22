import { useState, type FormEvent } from 'react';

import {
  AdjustLeaveBalanceEntitlementAdminDocument,
  UpsertLeaveBalanceAdminDocument,
  type AdjustLeaveBalanceEntitlementAdminMutationVariables,
} from '../../../api/graphql/graphql';
import { captureGuidanceFormSave } from '../../../guidance/tourNavigation';
import type { useActionFeedback } from '../../../hooks/useActionFeedback';
import type { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import { createAdjustmentForm, createBalanceForm } from '../leaveSettingsUtils';

type Dependencies = {
  client: ReturnType<typeof useGraphClient>;
  notifyAction: ReturnType<typeof useActionFeedback>;
  refresh: () => Promise<void>;
  setError: (message: string | null) => void;
};

export function useAdminLeaveBalances({
  client,
  currentYear,
  notifyAction,
  refresh,
  setError,
}: Dependencies & { currentYear: number }) {
  const [balanceForm, setBalanceForm] = useState(createBalanceForm(currentYear));
  const [adjustmentForm, setAdjustmentForm] = useState(createAdjustmentForm(currentYear));
  const saveBalance = async (event: FormEvent) => {
    event.preventDefault();
    const markSaved = captureGuidanceFormSave(event.currentTarget);
    try {
      setError(null);
      await client.request(UpsertLeaveBalanceAdminDocument, {
        input: {
          employeeId: balanceForm.employeeId.trim(),
          leaveTypeId: balanceForm.leaveTypeId,
          year: Number(balanceForm.year),
          entitledDays: balanceForm.entitled,
          usedDays: balanceForm.used,
          pendingDays: balanceForm.pending,
          carriedForwardDays: balanceForm.carried,
        },
      });
      notifyAction('saved');
      markSaved();
      await refresh();
    } catch (err) {
      setError(graphQlUserMessage(err));
    }
  };

  const adjustBalance = async (event: FormEvent) => {
    event.preventDefault();
    const markSaved = captureGuidanceFormSave(event.currentTarget);
    try {
      setError(null);
      const variables: AdjustLeaveBalanceEntitlementAdminMutationVariables = {
        input: {
          employeeId: adjustmentForm.employeeId.trim(),
          leaveTypeId: adjustmentForm.leaveTypeId,
          year: Number(adjustmentForm.year),
          entitledDelta: adjustmentForm.delta,
        },
      };
      await client.request(AdjustLeaveBalanceEntitlementAdminDocument, variables);
      notifyAction('updated');
      markSaved();
      await refresh();
    } catch (err) {
      setError(graphQlUserMessage(err));
    }
  };

  return {
    balanceForm,
    setBalanceForm,
    adjustmentForm,
    setAdjustmentForm,
    saveBalance,
    adjustBalance,
  };
}
