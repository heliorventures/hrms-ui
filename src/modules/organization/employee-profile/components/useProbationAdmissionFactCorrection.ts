import type { GraphQLClient } from 'graphql-request';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';

import { useAsyncScope } from '../../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../../utils/graphqlUserMessage';

import {
  previewAdmissionFacts,
  reviewAdmissionFacts,
  type AdmissionCorrectionInput,
  type AdmissionFacts,
  type AdmissionPreview,
} from './probationAdmissionFactRequests';
import { refreshAdmissionFacts, useProbationAdmissionFacts } from './useProbationAdmissionFacts';

function correctionInput(
  employeeId: string,
  facts: AdmissionFacts,
  date: string,
  employmentType: string
): AdmissionCorrectionInput {
  return {
    employeeId,
    expectedEmployeeRevision: facts.employeeRevision,
    expectedFactsRevision: facts.factsRevision,
    expectedAdmissionId: facts.admissionId,
    expectedCaseRevision: facts.caseRevision,
    dateOfJoining: date,
    employmentType: employmentType.trim() || null,
  };
}

export function useProbationAdmissionFactCorrection(
  client: GraphQLClient,
  employeeId: string,
  ownerIdentity: unknown,
  allowed: boolean,
  onCorrected: () => void
) {
  const [reason, setReason] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [reviewed, setReviewed] = useState<{
    preview: AdmissionPreview;
    input: AdmissionCorrectionInput;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState('');
  const draftRevision = useRef(0);
  const owner = useMemo(
    () => ({ client, employeeId, ownerIdentity }),
    [client, employeeId, ownerIdentity]
  );
  const scope = useAsyncScope(owner, allowed);
  const { facts, setFacts, loaded, date, setDate, employmentType, setEmploymentType } =
    useProbationAdmissionFacts(client, employeeId, allowed, scope, setBusy, setError);
  useLayoutEffect(() => {
    draftRevision.current += 1;
    setReason('');
    setAcknowledged(false);
    setReviewed(null);
    setBusy(false);
    setApplying(false);
    setError('');
  }, [scope]);
  const invalidate = () => {
    draftRevision.current += 1;
    setReviewed(null);
    setAcknowledged(false);
    setError('');
  };
  const updateDate = (value: string) => {
    invalidate();
    setDate(value);
  };
  const updateEmploymentType = (value: string) => {
    invalidate();
    setEmploymentType(value);
  };
  async function preview() {
    if (!facts || !date) return;
    const lease = scope.begin();
    if (!lease) return;
    const revision = draftRevision.current;
    const current = () => lease.isCurrent() && revision === draftRevision.current;
    const input = correctionInput(employeeId, facts, date, employmentType);
    setBusy(true);
    setError('');
    setReviewed(null);
    setAcknowledged(false);
    try {
      const value = await previewAdmissionFacts(client, input);
      if (!current()) return;
      setReviewed({ preview: value, input });
    } catch (err: unknown) {
      if (current()) setError(graphQlUserMessage(err));
    } finally {
      if (lease.isCurrent()) setBusy(false);
      lease.release();
    }
  }
  async function submit() {
    if (!reviewed || !reason.trim() || (reviewed.preview.requiredRetained && !acknowledged)) return;
    const lease = scope.begin();
    if (!lease) return;
    const revision = draftRevision.current;
    const current = () => lease.isCurrent() && revision === draftRevision.current;
    setBusy(true);
    setApplying(true);
    setError('');
    try {
      await reviewAdmissionFacts(client, reviewed.input, reason, acknowledged);
      if (current()) onCorrected();
    } catch (err: unknown) {
      if (current()) {
        setReviewed(null);
        setError(graphQlUserMessage(err));
        await refreshAdmissionFacts(client, employeeId, current, (refreshed) => {
          setFacts(refreshed);
          setDate(refreshed?.dateOfJoining ?? '');
          setEmploymentType(refreshed?.employmentType ?? '');
          setAcknowledged(false);
        });
      }
    } finally {
      if (lease.isCurrent()) {
        setBusy(false);
        setApplying(false);
      }
      lease.release();
    }
  }
  return {
    facts,
    loaded,
    date,
    employmentType,
    reason,
    acknowledged,
    reviewed,
    busy,
    applying,
    error,
    updateDate,
    updateEmploymentType,
    setReason,
    setAcknowledged,
    preview,
    submit,
  };
}
