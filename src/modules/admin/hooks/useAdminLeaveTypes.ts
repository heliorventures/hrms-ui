import { useState, type FormEvent } from 'react';

import {
  DeleteLeaveTypeAdminDocument,
  UpsertLeaveTypeAdminDocument,
} from '../../../api/graphql/graphql';
import type { useDialogs } from '../../../contexts/DialogContext';
import type { useActionFeedback } from '../../../hooks/useActionFeedback';
import type { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import type { LeaveTypeForm, LeaveTypeRow } from '../leaveSettingsTypes';
import {
  createLeaveTypeForm,
  DEFAULT_LEAVE_TYPE_FORM,
  DELETE_LEAVE_TYPE_DIALOG,
  numberOrNull,
} from '../leaveSettingsUtils';

type Dependencies = {
  client: ReturnType<typeof useGraphClient>;
  confirm: ReturnType<typeof useDialogs>['confirm'];
  notifyAction: ReturnType<typeof useActionFeedback>;
  refresh: () => Promise<void>;
  setError: (message: string | null) => void;
};

export function useAdminLeaveTypes({
  client,
  confirm,
  notifyAction,
  refresh,
  setError,
}: Dependencies) {
  const [typeModal, setTypeModal] = useState(false);
  const [editTypeId, setEditTypeId] = useState<string | null>(null);
  const [typeForm, setTypeForm] = useState<LeaveTypeForm>(DEFAULT_LEAVE_TYPE_FORM);
  const openNewType = () => {
    setEditTypeId(null);
    setTypeForm(DEFAULT_LEAVE_TYPE_FORM);
    setTypeModal(true);
  };

  const openEditType = (row: LeaveTypeRow) => {
    setEditTypeId(row.id);
    setTypeForm(createLeaveTypeForm(row));
    setTypeModal(true);
  };

  const saveType = async (event: FormEvent) => {
    event.preventDefault();
    try {
      setError(null);
      await client.request(UpsertLeaveTypeAdminDocument, {
        input: {
          id: editTypeId,
          name: typeForm.name.trim(),
          isPaid: typeForm.isPaid,
          carryForward: typeForm.carryForward,
          maxCarryForwardDays: numberOrNull(typeForm.maxCf),
          sandwichRule: typeForm.sandwich,
          halfDayAllowed: typeForm.halfDay,
          requiresDocument: typeForm.reqDoc,
        },
      });
      notifyAction('saved');
      setTypeModal(false);
      await refresh();
    } catch (err) {
      setError(graphQlUserMessage(err));
    }
  };

  const deleteType = async (id: string) => {
    const ok = await confirm(DELETE_LEAVE_TYPE_DIALOG);
    if (!ok) return;
    try {
      setError(null);
      await client.request(DeleteLeaveTypeAdminDocument, { leaveTypeId: id });
      notifyAction('removed');
      await refresh();
    } catch (err) {
      setError(graphQlUserMessage(err));
    }
  };

  return {
    typeModal,
    setTypeModal,
    editTypeId,
    typeForm,
    setTypeForm,
    openNewType,
    openEditType,
    saveType,
    deleteType,
  };
}
