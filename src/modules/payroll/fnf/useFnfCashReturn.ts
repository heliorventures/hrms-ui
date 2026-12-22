import type { GraphQLClient } from 'graphql-request';
import { useState } from 'react';

import {
  FnfCashReturnCandidatesDocument,
  ReturnFnfCashSettlementDocument,
} from '../../../api/bank-payments/graphql';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import { useBankCommand } from '../bank/useBankCommand';

export type Candidate = {
  settlementId: string;
  liabilityId: string;
  employeeId: string;
  fnfId: string;
  sourceVersion: string;
  revision: number;
  fingerprint: string;
  employeeCode: string;
  employeeName: string;
  paymentReference: string;
  amountMinor: string;
  reversedMinor: string;
};

export const useFnfCashReturn = (
  client: GraphQLClient,
  fnfId?: string,
  onAccepted?: () => void | Promise<void>
) => {
  const scope = useAsyncScope(client);
  const command = useBankCommand();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Candidate[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [selected, setSelected] = useState('');
  const [amount, setAmount] = useState('');
  const [valueDate, setValueDate] = useState('');
  const [reference, setReference] = useState('');
  const [evidence, setEvidence] = useState('');
  const [reason, setReason] = useState('');
  const [checked, setChecked] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const candidate = items.find((item) => item.settlementId === selected);

  const load = async (after: string | null = null) => {
    const request = scope.begin();
    if (!request) return;
    try {
      const result = await client.request<{
        fnfCashReturnCandidates: { items: Candidate[]; next: string | null };
      }>(FnfCashReturnCandidatesDocument, { after, first: 25, fnfId: fnfId ?? null });
      if (!request.isCurrent()) return;
      setItems((previous) =>
        after
          ? [...previous, ...result.fnfCashReturnCandidates.items]
          : result.fnfCashReturnCandidates.items
      );
      setNext(result.fnfCashReturnCandidates.next);
      setError('');
    } catch (cause) {
      if (request.isCurrent()) setError(graphQlUserMessage(cause));
    } finally {
      request.release();
    }
  };

  const save = () => {
    if (!candidate || !checked) return;
    const input = {
      settlementId: candidate.settlementId,
      liabilityId: candidate.liabilityId,
      employeeId: candidate.employeeId,
      fnfId: candidate.fnfId,
      sourceVersion: candidate.sourceVersion,
      revision: candidate.revision,
      fingerprint: candidate.fingerprint,
      amount,
      valueDate,
      externalReference: reference,
      evidence,
      reason,
    };
    const isCurrent = scope.capture();
    void command.run(
      input,
      (requestId) =>
        client.request(ReturnFnfCashSettlementDocument, {
          input: { ...input, requestId },
        }),
      () => {
        if (!isCurrent()) return;
        setSelected('');
        setChecked(false);
        setAmount('');
        setReference('');
        setEvidence('');
        setReason('');
        setMessage('Cash return recorded. The issued statement remains unchanged.');
        void load();
        void Promise.resolve()
          .then(() => onAccepted?.())
          .catch(() => {
            if (isCurrent())
              setError('Return was recorded, but the surrounding view could not be refreshed.');
          });
      }
    );
  };

  return {
    command,
    open,
    setOpen,
    items,
    next,
    selected,
    setSelected,
    amount,
    setAmount,
    valueDate,
    setValueDate,
    reference,
    setReference,
    evidence,
    setEvidence,
    reason,
    setReason,
    checked,
    setChecked,
    message,
    error,
    candidate,
    load,
    save,
  };
};
