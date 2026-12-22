import type { GraphQLClient } from 'graphql-request';

import {
  PayrollRegisterCsvDocument,
  ReviewPayrollDraftDocument,
} from '../../../api/graphql/graphql';
import { SetPayrollCyclePaymentDateDocument } from '../../../api/loans/graphql';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import { downloadCsv } from '../payrollCsvDownload';
import { calculateMutation, draftQuery, type PayrollDraft } from '../taxProjectionTypes';

interface Options {
  client: GraphQLClient;
  enabled: boolean;
  draft: PayrollDraft | null;
  runBusy: string | null;
  lifetime: { current: number };
  setDraft: (value: PayrollDraft | null) => void;
  setRunBusy: (value: string | null) => void;
  setRunError: (value: string | null) => void;
  setRunOk: (value: string | null) => void;
  reload: () => Promise<void>;
  setPreviousDraft: (value: PayrollDraft | null) => void;
}

async function runPayroll(options: Options, cycleId: string) {
  const {
    client,
    enabled,
    runBusy,
    lifetime,
    setRunBusy,
    setRunError,
    setDraft,
    setRunOk,
    setPreviousDraft,
  } = options;

  if (!enabled || runBusy) return;
  const generation = lifetime.current;
  setRunBusy(cycleId);
  setRunError(null);
  setDraft(null);
  setRunOk(null);
  try {
    const existing = await client.request<{ payrollDraft: PayrollDraft | null }>(draftQuery, {
      cycleId,
    });
    if (generation !== lifetime.current) return;
    setPreviousDraft(existing.payrollDraft);
    const value = await client.request<{ calculatePayrollCycle: PayrollDraft }>(calculateMutation, {
      cycleId,
      expectedRevision: existing.payrollDraft?.revision ?? null,
    });
    if (generation === lifetime.current) setDraft(value.calculatePayrollCycle);
  } catch (cause) {
    if (generation === lifetime.current) setRunError(graphQlUserMessage(cause));
  } finally {
    if (generation === lifetime.current) setRunBusy(null);
  }
}

async function openDraft(options: Options, cycleId: string) {
  const { client, enabled, runBusy, lifetime, setDraft, setRunBusy, setRunError, setRunOk } =
    options;
  if (!enabled || runBusy) return;
  const generation = lifetime.current;
  setRunBusy(cycleId);
  setRunError(null);
  setRunOk(null);
  try {
    const result = await client.request<{ payrollDraft: PayrollDraft | null }>(draftQuery, {
      cycleId,
    });
    if (generation !== lifetime.current) return;
    setDraft(result.payrollDraft);
    if (!result.payrollDraft)
      setRunOk('No stored draft yet. An authorized preparer must calculate this cycle.');
  } catch (cause) {
    if (generation === lifetime.current) setRunError(graphQlUserMessage(cause));
  } finally {
    if (generation === lifetime.current) setRunBusy(null);
  }
}

async function review(
  options: Options,
  action: 'SUBMIT' | 'APPROVE' | 'REJECT',
  reason: string,
  employees: string[]
) {
  const {
    client,
    enabled,
    draft,
    runBusy,
    lifetime,
    setDraft,
    setRunBusy,
    setRunError,
    setRunOk,
    reload,
  } = options;
  if (!enabled || !draft || runBusy) return;
  const generation = lifetime.current;
  setRunBusy(draft.cycle_id);
  setRunError(null);
  try {
    const result = await client.request<{ reviewPayrollDraft: PayrollDraft }>(
      ReviewPayrollDraftDocument,
      {
        cycleId: draft.cycle_id,
        draftRevision: draft.revision,
        fingerprint: draft.fingerprint,
        action,
        reason,
        acknowledgement: { provisional_tax_employees: employees },
      }
    );
    if (generation !== lifetime.current) return;
    setDraft(result.reviewPayrollDraft);
    setRunOk(`Payroll review recorded: ${action.toLowerCase()}.`);
    await reload();
  } catch (cause) {
    if (generation === lifetime.current) setRunError(graphQlUserMessage(cause));
  } finally {
    if (generation === lifetime.current) setRunBusy(null);
  }
}

async function downloadRegister(options: Options) {
  const { client, enabled, draft, runBusy, lifetime, setRunBusy, setRunError } = options;
  if (!enabled || !draft || runBusy) return;
  const generation = lifetime.current;
  setRunBusy(draft.cycle_id);
  setRunError(null);
  try {
    const result = await client.request<{ payrollRegisterCsv: string }>(
      PayrollRegisterCsvDocument,
      { cycleId: draft.cycle_id, draftRevision: draft.revision, fingerprint: draft.fingerprint }
    );
    if (generation === lifetime.current)
      downloadCsv(
        `salary-muster-${draft.cycle_id}-r${draft.revision}.csv`,
        result.payrollRegisterCsv
      );
  } catch (cause) {
    if (generation === lifetime.current) setRunError(graphQlUserMessage(cause));
  } finally {
    if (generation === lifetime.current) setRunBusy(null);
  }
}

async function savePaymentDate(options: Options, paymentDate: string) {
  const {
    client,
    enabled,
    draft,
    runBusy,
    lifetime,
    setDraft,
    setRunBusy,
    setRunError,
    setRunOk,
    reload,
  } = options;
  if (!enabled || !draft || runBusy) return;
  const generation = lifetime.current;
  setRunBusy(draft.cycle_id);
  setRunError(null);
  setRunOk(null);
  try {
    await client.request(SetPayrollCyclePaymentDateDocument, {
      cycleId: draft.cycle_id,
      paymentDate,
      expectedRevision: draft.revision,
    });
    if (generation !== lifetime.current) return;
    setDraft(null);
    setRunOk('Payment date saved. Calculate and review payroll again.');
    await reload();
  } catch (cause) {
    if (generation === lifetime.current) setRunError(graphQlUserMessage(cause));
  } finally {
    if (generation === lifetime.current) setRunBusy(null);
  }
}

async function repairPaymentDate(options: Options, cycleId: string, paymentDate: string) {
  const { client, enabled, runBusy, lifetime, setDraft, setRunBusy, setRunError, setRunOk, reload } = options;
  if (!enabled || runBusy || !paymentDate) return;
  const generation = lifetime.current;
  setRunBusy(cycleId);
  setRunError(null);
  setRunOk(null);
  try {
    await client.request(SetPayrollCyclePaymentDateDocument, {
      cycleId,
      paymentDate,
      expectedRevision: null,
    });
    if (generation !== lifetime.current) return;
    setDraft(null);
    setRunOk('Payment date saved. Calculate and review payroll.');
    await reload();
  } catch (cause) {
    if (generation === lifetime.current) setRunError(graphQlUserMessage(cause));
  } finally {
    if (generation === lifetime.current) setRunBusy(null);
  }
}

export const createPayrollReviewCommands = (options: Options) => ({
  runPayroll: (cycleId: string) => runPayroll(options, cycleId),
  openDraft: (cycleId: string) => openDraft(options, cycleId),
  review: (action: 'SUBMIT' | 'APPROVE' | 'REJECT', reason: string, employees: string[]) =>
    review(options, action, reason, employees),
  downloadRegister: () => downloadRegister(options),
  savePaymentDate: (paymentDate: string) => savePaymentDate(options, paymentDate),
  repairPaymentDate: (cycleId: string, paymentDate: string) =>
    repairPaymentDate(options, cycleId, paymentDate),
});
