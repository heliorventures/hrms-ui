import type { GraphQLClient } from 'graphql-request';
import { useEffect, useRef, useState } from 'react';

import { useDialogs } from '../../../contexts/DialogContext';
import { useFeedbackState } from '../../../hooks/useFeedbackState';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import { finalizeMutation, type PayrollDraft } from '../taxProjectionTypes';

import { createPayrollReviewCommands } from './payrollReviewCommands';

const FINALIZATION_CONFIRMATION = {
  title: 'Generate approved payslips?',
  message:
    'This saves the reviewed payslips and prevents recalculation of this cycle. It does not transfer salary or remit tax.',
  confirmLabel: 'Generate payslips',
  cancelLabel: 'Keep draft',
  variant: 'danger',
} as const;

const generationReady = (
  draft: PayrollDraft | null,
  enabled: boolean,
  busy: string | null
): draft is PayrollDraft => enabled && !busy && draft?.review?.status === 'APPROVED_LOCKED';

export const usePayrollDraftActions = (
  client: GraphQLClient,
  enabled: boolean,
  ownerKey: string,
  reload: () => Promise<void>
) => {
  const { confirm } = useDialogs();
  const [draftState, setDraftState] = useState<{ owner: string; value: PayrollDraft | null }>({
    owner: ownerKey,
    value: null,
  });
  const draft = draftState.owner === ownerKey && enabled ? draftState.value : null;
  const setDraft = (value: PayrollDraft | null) => setDraftState({ owner: ownerKey, value });
  const [runBusy, setRunBusy] = useState<string | null>(null);
  const [runError, setRunError] = useFeedbackState<string | null>(null, 'error');
  const [runOk, setRunOk] = useState<string | null>(null);
  const [previousDraft, setPreviousDraft] = useState<PayrollDraft | null>(null);
  const lifetime = useRef(0);
  useEffect(() => {
    const generation = ++lifetime.current;
    setDraftState({ owner: ownerKey, value: null });
    setRunBusy(null);
    setRunError(null);
    setRunOk(null);
    setPreviousDraft(null);
    return () => {
      lifetime.current = generation + 1;
    };
  }, [ownerKey, enabled, setRunError]);
  const finalize = async (employees: string[]) => {
    if (!generationReady(draft, enabled, runBusy)) return;
    const generation = lifetime.current;
    const approved = await confirm(FINALIZATION_CONFIRMATION);
    if (!approved || generation !== lifetime.current) return;
    setRunBusy(draft.cycle_id);
    setRunError(null);
    try {
      await client.request(finalizeMutation, {
        cycleId: draft.cycle_id,
        draftRevision: draft.revision,
        fingerprint: draft.fingerprint,
        acknowledgement: { provisional_tax_employees: employees },
      });
      if (generation !== lifetime.current) return;
      setDraft(null);
      setRunOk('Approved payslips generated.');
      await reload();
    } catch (cause) {
      if (generation === lifetime.current) {
        setRunError(
          `${graphQlUserMessage(cause)} Reload the stored muster; reject for correction before recalculating an approved revision.`
        );
        setDraft(null);
      }
    } finally {
      if (generation === lifetime.current) setRunBusy(null);
    }
  };
  const reviews = createPayrollReviewCommands({
    client,
    enabled,
    draft,
    runBusy,
    lifetime,
    setDraft,
    setRunBusy,
    setRunError,
    setRunOk,
    setPreviousDraft,
    reload,
  });
  return { draft, previousDraft, finalize, runBusy, runError, runOk, ...reviews };
};
