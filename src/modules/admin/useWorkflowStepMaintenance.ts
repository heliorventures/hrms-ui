import { useState } from 'react';

import {
  AdminDeleteWorkflowStepDocument,
  AdminReorderWorkflowStepsDocument,
} from '../../api/graphql/graphql';
import { useFeedbackState } from '../../hooks/useFeedbackState';
import { graphQlUserMessage } from '../../utils/graphqlUserMessage';

import { validProbationOrder } from './probationWorkflowSetup';
import type { useWorkflowData } from './useWorkflowData';

type WorkspaceData = ReturnType<typeof useWorkflowData>;
export const useWorkflowStepMaintenance = ({
  client,
  stepsData,
  refresh,
}: Pick<WorkspaceData, 'client' | 'stepsData' | 'refresh'>) => {
  const [delStepBusy, setDelStepBusy] = useState<string | null>(null);
  const [reorderBusyWfId, setReorderBusyWfId] = useState<string | null>(null);
  const [sMsg, setSMsg] = useFeedbackState<string | null>(null, 'info');
  const onDeleteStep = async (stepId: string) => {
    if (!stepsData?.workflowsWithSteps.some((row) => row.steps.some((step) => step.id === stepId)))
      return;
    setDelStepBusy(stepId);
    setSMsg(null);
    try {
      await client.request(AdminDeleteWorkflowStepDocument, { stepId: stepId.trim() });
      await refresh();
      setSMsg('Step removed.', 'success');
    } catch (err) {
      setSMsg(graphQlUserMessage(err), 'error');
    } finally {
      setDelStepBusy(null);
    }
  };

  const onReorderSteps = async (workflowId: string, orderedStepIds: string[]) => {
    const row = stepsData?.workflowsWithSteps.find(
      (workflow) => workflow.workflow.id === workflowId
    );
    if (
      !row ||
      !orderedStepIds.length ||
      orderedStepIds.length !== row.steps.length ||
      new Set(orderedStepIds).size !== orderedStepIds.length ||
      orderedStepIds.some((id) => !row.steps.some((step) => step.id === id))
    )
      return;
    if (
      row.workflow.entityType === 'PROBATION_CONFIRMATION' &&
      !validProbationOrder(row.steps, orderedStepIds)
    ) {
      setSMsg(
        'Probation stages must be HR only, or HOD assessment followed by HR confirmation.',
        'error'
      );
      return;
    }
    setReorderBusyWfId(workflowId);
    setSMsg(null);
    try {
      await client.request(AdminReorderWorkflowStepsDocument, {
        workflowId,
        stepIdsOrdered: orderedStepIds,
      });
      await refresh();
      setSMsg('Steps reordered.', 'success');
    } catch (err) {
      setSMsg(graphQlUserMessage(err), 'error');
      throw err;
    } finally {
      setReorderBusyWfId(null);
    }
  };

  return { delStepBusy, reorderBusyWfId, sMsg, setSMsg, onDeleteStep, onReorderSteps };
};
