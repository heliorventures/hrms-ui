import { useState, type FormEvent } from 'react';

import {
  AdminCreateWorkflowDocument,
  AdminCreateWorkflowStepDocument,
} from '../../api/graphql/graphql';
import { useFeedbackState } from '../../hooks/useFeedbackState';
import { graphQlUserMessage } from '../../utils/graphqlUserMessage';

import { probationStageSelection, workflowStepAuthority } from './probationWorkflowSetup';
import type { useWorkflowData } from './useWorkflowData';
import { useWorkflowStepMaintenance } from './useWorkflowStepMaintenance';
import {
  workflowTypesForDomain,
  workflowBelongsToDomain,
  workflowType,
  type WorkflowDomain,
} from './workflowSetup';

type WorkspaceData = ReturnType<typeof useWorkflowData>;

export function useWorkflowCreation(
  domain: WorkflowDomain,
  { client, data, refresh }: WorkspaceData,
  setSWorkflowId: (id: string) => void
) {
  const workflowTypes = workflowTypesForDomain(domain);
  const [wName, setWName] = useState(`${workflowTypes[0].label} Approval`);
  const [wEntity, setWEntity] = useState<string>(workflowTypes[0].value);
  const [firstApprover, setFirstApprover] = useState('PERMISSION');
  const [wBusy, setWBusy] = useState(false);
  const [wMsg, setWMsg] = useFeedbackState<string | null>(null, 'info');
  const hasWorkflow = data?.workflows.some(
    (workflow) => workflow.entityType === wEntity && workflow.isActive
  );

  const onCreateWorkflow = async (e: FormEvent) => {
    e.preventDefault();
    if (!workflowBelongsToDomain(wEntity, domain)) return;
    if (!wName.trim()) {
      setWMsg('Name is required', 'error');
      return;
    }
    setWMsg(null);
    setWBusy(true);
    try {
      const created = await client.request(AdminCreateWorkflowDocument, {
        input: {
          name: wName.trim(),
          entityType: wEntity,
          isActive: true,
          initialApproverType: wEntity === 'PROBATION_CONFIRMATION' ? null : firstApprover,
        },
      });
      setSWorkflowId(created.createWorkflow.id);
      await refresh();
      setWMsg(
        wEntity === 'PROBATION_CONFIRMATION'
          ? 'Workflow created. Add HR confirmation, or HOD assessment followed by HR confirmation.'
          : 'Workflow ready. Its first approval step has been added.',
        'success'
      );
    } catch (err) {
      setWMsg(graphQlUserMessage(err), 'error');
    } finally {
      setWBusy(false);
    }
  };

  return {
    workflowTypes,
    wName,
    setWName,
    wEntity,
    setWEntity,
    firstApprover,
    setFirstApprover,
    wBusy,
    wMsg,
    setWMsg,
    hasWorkflow,
    onCreateWorkflow,
  };
}

export function useWorkflowSteps({ client, data, stepsData, refresh }: WorkspaceData) {
  const [sWorkflowId, setSWorkflowId] = useState('');
  const [sName, setSName] = useState('Approve');
  const [sApprover, setSApprover] = useState('PERMISSION');
  const [sSla, setSSla] = useState<number | null>(48);
  const [sBusy, setSBusy] = useState(false);
  const maintenance = useWorkflowStepMaintenance({ client, stepsData, refresh });
  const { setSMsg } = maintenance;
  const [sProbationStage, setSProbationStage] = useState('employee:probation_hod');

  const selectedWorkflow = data?.workflows.find((workflow) => workflow.id === sWorkflowId);
  const selectedSteps =
    stepsData?.workflowsWithSteps.find((row) => row.workflow.id === sWorkflowId)?.steps ?? [];
  const nextOrder = Math.max(0, ...selectedSteps.map((step) => step.sequenceOrder)) + 1;
  const probation = probationStageSelection(
    selectedWorkflow?.entityType,
    selectedSteps,
    sProbationStage
  );
  const onCreateStep = async (e: FormEvent) => {
    e.preventDefault();
    const selectedType = selectedWorkflow && workflowType(selectedWorkflow.entityType);
    const approval =
      selectedType && workflowStepAuthority(probation, sApprover, selectedType.permission);
    if (!selectedWorkflow || !approval || !sName.trim() || !stepsData) {
      setSMsg(
        'Select a workflow and enter a step name. Reload the page if steps could not be loaded.',
        'error'
      );
      return;
    }
    setSMsg(null);
    setSBusy(true);
    try {
      await client.request(AdminCreateWorkflowStepDocument, {
        input: {
          workflowId: sWorkflowId.trim(),
          sequenceOrder: nextOrder,
          stepName: sName.trim(),
          ...approval,
          approverRoleId: null,
          canSkip: false,
          slaHours: sSla !== null && sSla > 0 ? sSla : null,
        },
      });
      await refresh();
      setSMsg('Step created.', 'success');
    } catch (err) {
      setSMsg(graphQlUserMessage(err), 'error');
    } finally {
      setSBusy(false);
    }
  };

  return {
    sWorkflowId,
    setSWorkflowId,
    sName,
    setSName,
    sApprover,
    setSApprover,
    sSla,
    setSSla,
    sBusy,
    ...maintenance,
    probation,
    setSProbationStage,
    selectedWorkflow,
    nextOrder,
    onCreateStep,
  };
}
