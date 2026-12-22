import type { GraphQLClient } from 'graphql-request';
import { useState } from 'react';

import { RecordFnfCashDocument } from '../../../api/bank-payments/graphql';
import { formatMinor } from '../bank/bankModel';
import { useBankCommand } from '../bank/useBankCommand';

import { useFnfCashCandidates } from './useFnfCashCandidates';

const notifyAccepted = async (
  callback: (() => void | Promise<void>) | undefined,
  isCurrent: () => boolean,
  setError: (message: string) => void
) => {
  try {
    await callback?.();
  } catch {
    if (isCurrent())
      setError('Cash was recorded, but the surrounding view could not be refreshed.');
  }
};

export const useFnfCashWorkspace = (
  client: GraphQLClient,
  fnfId?: string,
  onAccepted?: () => void | Promise<void>
) => {
  const candidates = useFnfCashCandidates(client, fnfId);
  const { scope, candidate, setSelected, refresh } = candidates;
  const [refreshError, setRefreshError] = useState('');
  const [notice, setNotice] = useState('');
  const [amount, setAmount] = useState('');
  const [accountReference, setAccount] = useState('');
  const [externalReference, setReference] = useState('');
  const [valueDate, setDate] = useState('');
  const [evidence, setEvidence] = useState('');
  const [reason, setReason] = useState('');
  const [checked, setChecked] = useState(false);
  const command = useBankCommand();
  const save = () => {
    if (!candidate) return;
    const {
      fnfId: selectedFnf,
      employeeId,
      liabilityId,
      sourceVersion,
      revision,
      fingerprint,
    } = candidate;
    const input = {
      fnfId: selectedFnf,
      employeeId,
      liabilityId,
      sourceVersion,
      revision,
      fingerprint,
      amount,
      accountReference,
      externalReference,
      valueDate,
      evidence,
      reason,
    };
    void command.run(
      input,
      (requestId) =>
        client.request<{ recordFnfCash: { outstandingMinor: string; availableMinor: string } }>(
          RecordFnfCashDocument,
          { input: { ...input, requestId } }
        ),
      ({ recordFnfCash }) => {
        setNotice(
          `Cash recorded. Outstanding INR ${formatMinor(recordFnfCash.outstandingMinor)}; available INR ${formatMinor(recordFnfCash.availableMinor)}.`
        );
        setSelected('');
        setAmount('');
        setAccount('');
        setReference('');
        setDate('');
        setEvidence('');
        setReason('');
        setChecked(false);
        refresh();
        setRefreshError('');
        void notifyAccepted(onAccepted, scope.capture(), setRefreshError);
      }
    );
  };
  return {
    ...candidates,
    refreshError,
    notice,
    amount,
    setAmount,
    accountReference,
    setAccount,
    externalReference,
    setReference,
    valueDate,
    setDate,
    evidence,
    setEvidence,
    reason,
    setReason,
    checked,
    setChecked,
    command,
    save,
  };
};
