import type { GraphQLClient } from 'graphql-request';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';

import CASE from '../../../../api/documents/probationCase.graphql?raw';
import { useAuth } from '../../../../contexts/AuthContext';
import { useAsyncScope } from '../../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../../utils/graphqlUserMessage';

import {
  sendProbationCommand,
  type ProbationCase,
  type ProbationCommand,
} from './probationWorkflowCommand';
import { useProbationWorkflowDraft } from './useProbationWorkflowDraft';

export const useProbationWorkflow = ({
  client,
  employeeId,
  employeeRevision,
}: {
  client: GraphQLClient;
  employeeId: string;
  employeeRevision: number;
}) => {
  const { can } = useAuth();
  const canManage = can('employee:probation_manage');
  const canHod = can('employee:probation_hod');
  const canHr = can('employee:probation_hr');
  const canRead = canManage || canHod || canHr;
  const [item, setItem] = useState<ProbationCase | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const owner = useMemo(() => ({ client, employeeId }), [client, employeeId]);
  const scope = useAsyncScope(owner, canRead);
  const draft = useProbationWorkflowDraft(scope);
  useLayoutEffect(() => {
    setLoaded(false);
    setItem(null);
    setSaving(false);
    setError('');
  }, [scope]);
  const reload = useCallback(async () => {
    const isCurrent = scope.capture();
    try {
      const result = await client.request<{ probationCase: ProbationCase | null }>(CASE, {
        employeeId,
      });
      if (!isCurrent()) return;
      setItem(result.probationCase);
      setLoaded(true);
    } catch (err: unknown) {
      if (isCurrent()) {
        setError(graphQlUserMessage(err));
        setLoaded(true);
      }
    }
  }, [client, employeeId, scope]);
  const refresh = useCallback(async () => {
    const request = scope.begin();
    if (!request) return;
    setSaving(true);
    setError('');
    try {
      await reload();
    } finally {
      if (request.isCurrent()) setSaving(false);
      request.release();
    }
  }, [reload, scope]);
  useEffect(() => {
    if (canRead) void refresh();
  }, [canRead, refresh]);
  async function submit(kind: ProbationCommand) {
    const request = scope.begin();
    if (!request) return;
    setSaving(true);
    setError('');
    try {
      await sendProbationCommand(client, kind, employeeId, employeeRevision, item, draft);
      if (!request.isCurrent()) return;
      await reload();
      if (!request.isCurrent()) return;
      draft.setReason('');
      draft.setAssessment('');
    } catch (err) {
      if (request.isCurrent()) setError(graphQlUserMessage(err));
    } finally {
      if (request.isCurrent()) setSaving(false);
      request.release();
    }
  }
  return {
    canManage,
    canHod,
    canHr,
    canRead,
    item,
    loaded,
    error,
    saving,
    ...draft,
    refresh,
    submit,
  };
};
