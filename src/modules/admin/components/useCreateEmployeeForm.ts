import { useCallback, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react';

import { CreateEmployeeDocument } from '../../../api/graphql/graphql';
import { PERMISSIONS } from '../../../auth/permissions';
import { createPermissionService } from '../../../auth/permissionService';
import { useAuth } from '../../../contexts/AuthContext';
import { useActionFeedback } from '../../../hooks/useActionFeedback';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { useFeedbackState } from '../../../hooks/useFeedbackState';
import { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

import {
  emptyEmployeeForm,
  employeeFormError,
  employeeInput,
  employeeIntent,
  type UpdateEmployeeField,
} from './employeeCreateForm';
import { useEmployeeCreateDirectory } from './useEmployeeCreateDirectory';

export interface CreateEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
}
export const useCreateEmployeeForm = ({ isOpen, onClose, onCreated }: CreateEmployeeModalProps) => {
  const client = useGraphClient('client');
  const { clientSession } = useAuth();
  const access = createPermissionService(clientSession);
  const manageLogin = access.canScopedPermission(PERMISSIONS.roleManage, ['ALL']);
  const overrideCode = access.canScopedPermission(PERMISSIONS.employeeCodeOverride, ['ALL']);
  const owner = useMemo(
    () => ({ client, manageLogin, overrideCode }),
    [client, manageLogin, overrideCode]
  );
  const scope = useAsyncScope(owner, isOpen);
  const notifyAction = useActionFeedback();
  const [values, setValues] = useState(() => emptyEmployeeForm(manageLogin));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useFeedbackState<string | null>(null, 'error');
  const retry = useRef({ id: crypto.randomUUID(), payload: null as string | null });
  const directory = useEmployeeCreateDirectory(isOpen, manageLogin);
  const update = useCallback<UpdateEmployeeField>((key, value) => {
    setValues((previous) => ({ ...previous, [key]: value }));
  }, []);
  const reset = useCallback(() => {
    setValues(emptyEmployeeForm(manageLogin));
    setSubmitting(false);
    setError(null);
    retry.current = { id: crypto.randomUUID(), payload: null };
  }, [manageLogin, setError]);
  useLayoutEffect(() => {
    reset();
  }, [owner, isOpen, reset]);
  const close = () => {
    if (scope.isPending()) return;
    reset();
    onClose();
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = employeeFormError(values, { manageLogin, overrideCode });
    if (invalid) {
      setError(invalid);
      return;
    }
    const request = scope.begin();
    if (!request) return;
    setSubmitting(true);
    setError(null);
    try {
      const input = employeeInput(values, { manageLogin, overrideCode });
      const payload = employeeIntent(input);
      if (retry.current.payload !== null && retry.current.payload !== payload)
        retry.current.id = crypto.randomUUID();
      retry.current.payload = payload;
      await client.request(CreateEmployeeDocument, {
        input: { ...input, requestId: retry.current.id },
      });
      if (!request.isCurrent()) return;
      notifyAction('created');
      onCreated();
      reset();
      onClose();
    } catch (cause) {
      if (request.isCurrent()) setError(graphQlUserMessage(cause));
    } finally {
      if (request.isCurrent()) setSubmitting(false);
      request.release();
    }
  };
  return { values, update, directory, error, submitting, manageLogin, overrideCode, close, submit };
};
