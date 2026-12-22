import type { GraphQLClient } from 'graphql-request';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import {
  FinalizeReviewedFnfDocument,
  SaveFnfFinancialReviewDocument,
} from '../../../api/loans/graphql';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import type { LoanValues } from '../../loans/loanForm';

import { caseForm, loadCase, type CaseData, type ClaimForms } from './fnfCaseApi';
import { statementInput } from './fnfStatementInput';

export const useFnfCase = (client: GraphQLClient, separationId: string) => {
  const [date, setDate] = useState('');
  const owner = useMemo(() => ({ client, separationId, date }), [client, separationId, date]);
  const scope = useAsyncScope(owner);
  const loadSequence = useRef(0);
  const [data, setData] = useState<CaseData | null>(null);
  const [values, setValues] = useState<LoanValues>({ reason: '', legacyReason: '' });
  const [selected, setSelected] = useState<string[]>([]);
  const [claims, setClaims] = useState<ClaimForms>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(true);
  useLayoutEffect(() => {
    setDate('');
  }, [client, separationId]);
  useLayoutEffect(() => {
    setData(null);
    setValues({ reason: '', legacyReason: '' });
    setSelected([]);
    setClaims({});
    setMessage('');
    setBusy(false);
    setDirty(true);
  }, [scope]);
  const load = useCallback(async () => {
    if (!date) return;
    const isCurrent = scope.capture();
    if (!isCurrent()) return;
    const sequence = ++loadSequence.current;
    const result = await loadCase(client, separationId, date);
    if (!isCurrent() || sequence !== loadSequence.current) return;
    const form = caseForm(result.review);
    setData(result);
    setValues(form.values);
    setSelected(form.selected);
    setClaims(form.claims);
    setDirty(false);
  }, [client, date, separationId, scope]);
  const run = async (work: () => Promise<unknown>) => {
    const request = scope.begin();
    if (!request) return;
    setBusy(true);
    setMessage('');
    try {
      await work();
      if (request.isCurrent()) await load();
    } catch (cause) {
      if (request.isCurrent()) setMessage(graphQlUserMessage(cause));
    } finally {
      if (request.isCurrent()) setBusy(false);
      request.release();
    }
  };
  const save = () =>
    run(async () => {
      if (!data) return;
      await client.request(SaveFnfFinancialReviewDocument, {
        input: statementInput(data, separationId, date, selected, values, claims),
      });
    });
  const finalize = () =>
    run(async () => {
      if (!data?.review.revision || !data.review.fingerprint || dirty)
        throw new Error('Reload and review the saved exact statement before issuing it.');
      await client.request(FinalizeReviewedFnfDocument, {
        separationId,
        expectedRevision: data.review.revision,
        expectedFingerprint: data.review.fingerprint,
      });
    });
  return {
    date,
    setDate,
    data,
    values,
    setValues,
    selected,
    setSelected,
    claims,
    setClaims,
    message,
    busy,
    dirty,
    setDirty,
    load,
    run,
    save,
    finalize,
  };
};
