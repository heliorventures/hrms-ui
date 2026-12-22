import { useState, type FormEvent } from 'react';

import {
  DeleteLeavePolicyAdminDocument,
  UpsertLeavePolicyAdminDocument,
  type AdminLeaveConsoleQuery,
} from '../../../api/graphql/graphql';
import type { useDialogs } from '../../../contexts/DialogContext';
import type { useActionFeedback } from '../../../hooks/useActionFeedback';
import type { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import type { LeavePolicyRow } from '../leaveSettingsTypes';
import {
  createEmptyPolicyForm,
  DELETE_LEAVE_POLICY_DIALOG,
  nullableText,
  numberOrNull,
} from '../leaveSettingsUtils';

type Dependencies = {
  client: ReturnType<typeof useGraphClient>;
  confirm: ReturnType<typeof useDialogs>['confirm'];
  notifyAction: ReturnType<typeof useActionFeedback>;
  refresh: () => Promise<void>;
  setError: (message: string | null) => void;
};

export function useAdminLeavePolicies({
  client,
  confirm,
  notifyAction,
  refresh,
  setError,
  data,
}: Dependencies & { data: AdminLeaveConsoleQuery | null }) {
  const [policyModal, setPolicyModal] = useState(false);
  const [editPolicyId, setEditPolicyId] = useState<string | null>(null);
  const [policyForm, setPolicyForm] = useState(createEmptyPolicyForm());
  const openNewPolicy = () => {
    setEditPolicyId(null);
    setPolicyForm(createEmptyPolicyForm(data?.leaveTypes[0]?.id ?? ''));
    setPolicyModal(true);
  };

  const openEditPolicy = (row: LeavePolicyRow) => {
    setEditPolicyId(row.id);
    setPolicyForm({
      leaveTypeId: row.leaveTypeId,
      applicableTo: row.applicableTo ?? '',
      annual: String(row.annualEntitlement ?? ''),
      freq: row.accrualFrequency ?? '',
      accrualDays: row.accrualDays ?? '',
      maxCons: String(row.maxConsecutiveDays ?? ''),
      minNotice: String(row.minNoticeDays ?? ''),
    });
    setPolicyModal(true);
  };

  const savePolicy = async (event: FormEvent) => {
    event.preventDefault();
    try {
      setError(null);
      await client.request(UpsertLeavePolicyAdminDocument, {
        input: {
          id: editPolicyId,
          leaveTypeId: policyForm.leaveTypeId,
          applicableTo: nullableText(policyForm.applicableTo),
          annualEntitlement: numberOrNull(policyForm.annual),
          accrualFrequency: nullableText(policyForm.freq),
          accrualDays: nullableText(policyForm.accrualDays),
          maxConsecutiveDays: numberOrNull(policyForm.maxCons),
          minNoticeDays: numberOrNull(policyForm.minNotice),
        },
      });
      notifyAction('saved');
      setPolicyModal(false);
      await refresh();
    } catch (err) {
      setError(graphQlUserMessage(err));
    }
  };

  const deletePolicy = async (id: string) => {
    const ok = await confirm(DELETE_LEAVE_POLICY_DIALOG);
    if (!ok) return;
    try {
      setError(null);
      await client.request(DeleteLeavePolicyAdminDocument, { leavePolicyId: id });
      notifyAction('removed');
      await refresh();
    } catch (err) {
      setError(graphQlUserMessage(err));
    }
  };

  return {
    policyModal,
    setPolicyModal,
    editPolicyId,
    policyForm,
    setPolicyForm,
    openNewPolicy,
    openEditPolicy,
    savePolicy,
    deletePolicy,
  };
}
