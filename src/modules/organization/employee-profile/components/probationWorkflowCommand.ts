import type { GraphQLClient } from 'graphql-request';

import ASSESS from '../../../../api/documents/assessProbationCase.graphql?raw';
import CANCEL from '../../../../api/documents/cancelProbationCase.graphql?raw';
import DECIDE from '../../../../api/documents/decideProbationCase.graphql?raw';
import REROUTE from '../../../../api/documents/rerouteProbationCase.graphql?raw';
import RETRY from '../../../../api/documents/retryProbationRelease.graphql?raw';
import START from '../../../../api/documents/startProbationCase.graphql?raw';

export type ProbationCase = {
  id: string;
  revision: number;
  state: string;
  eligibleFrom: string;
  baselineEligibleFrom: string;
  workflowStepId: string | null;
  assessment: string | null;
  recommendation: string | null;
  confirmationDate: string | null;
  releaseStatus: string | null;
  releaseReason: string | null;
  employeeRevision: number;
};
export type ProbationCommand = 'start' | 'assess' | 'decide' | 'retry' | 'reroute' | 'cancel';
type Draft = {
  assessment: string;
  recommendation: string;
  outcome: string;
  date: string;
  reason: string;
};

export const sendProbationCommand = async (
  client: GraphQLClient,
  kind: ProbationCommand,
  employeeId: string,
  employeeRevision: number,
  item: ProbationCase | null,
  draft: Draft
) => {
  if (kind === 'start') {
    await client.request(START, {
      input: { employeeId, expectedEmployeeRevision: item?.employeeRevision ?? employeeRevision },
    });
    return;
  }
  if (!item) throw new Error('Refresh the confirmation case before submitting.');
  const input = { caseId: item.id, expectedRevision: item.revision, reason: draft.reason.trim() };
  if (kind === 'retry' || kind === 'reroute' || kind === 'cancel') {
    await client.request({ retry: RETRY, reroute: REROUTE, cancel: CANCEL }[kind], { input });
    return;
  }
  if (!item.workflowStepId)
    throw new Error('Refresh the active confirmation stage before submitting.');
  if (kind === 'assess') {
    await client.request(ASSESS, {
      input: {
        ...input,
        workflowStepId: item.workflowStepId,
        assessment: draft.assessment.trim(),
        recommendation: draft.recommendation,
      },
    });
    return;
  }
  await client.request(DECIDE, {
    input: {
      ...input,
      workflowStepId: item.workflowStepId,
      outcome: draft.outcome,
      effectiveDate: draft.outcome === 'REJECT' ? null : draft.date,
    },
  });
};
