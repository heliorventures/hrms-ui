export type ProbationStep = {
  id: string;
  sequenceOrder: number;
  approverPermission?: string | null;
  approverType?: string | null;
  canSkip?: boolean;
};

const HOD = 'employee:probation_hod';
const HR = 'employee:probation_hr';
const choices = [
  { value: HOD, label: 'HOD assessment' },
  { value: HR, label: 'HR confirmation' },
];
const permissionStage = (step: ProbationStep) =>
  step.approverType === 'PERMISSION' && step.canSkip === false;

export const probationStageChoices = (steps: readonly ProbationStep[]) => {
  if (!steps.length) return choices;
  if (steps.length === 1 && permissionStage(steps[0]) && steps[0].approverPermission === HOD)
    return [choices[1]];
  return [];
};
export const validProbationOrder = (steps: readonly ProbationStep[], ids: readonly string[]) => {
  if (ids.length !== steps.length || new Set(ids).size !== ids.length) return false;
  const ordered = ids.map((id) => steps.find((step) => step.id === id));
  if (ordered.some((step) => !step || !permissionStage(step))) return false;
  const stages = ordered.map((step) => step?.approverPermission).join(',');
  return stages === HR || stages === `${HOD},${HR}`;
};
export const probationStageLabel = (step: ProbationStep) =>
  choices.find((choice) => choice.value === step.approverPermission)?.label;
export const probationSetupStatus = (steps: readonly ProbationStep[]) => {
  const ordered = [...steps].sort((a, b) => a.sequenceOrder - b.sequenceOrder);
  if (
    !validProbationOrder(
      steps,
      ordered.map((step) => step.id)
    )
  )
    return 'Incomplete: add HR confirmation after any HOD assessment before selecting this workflow in probation policy.';
  return ordered.length === 1
    ? 'Ready for HR-only confirmation.'
    : 'Ready for HOD assessment followed by HR confirmation.';
};
export const probationStageSelection = (
  entityType: string | undefined,
  steps: readonly ProbationStep[],
  preferred: string
) => {
  if (entityType !== 'PROBATION_CONFIRMATION') return null;
  const options = probationStageChoices(steps);
  return {
    options,
    permission:
      options.find((choice) => choice.value === preferred)?.value ??
      options.find((choice) => choice.value !== preferred)?.value ??
      '',
  };
};
export const workflowStepAuthority = (
  probation: ReturnType<typeof probationStageSelection>,
  approver: string,
  permission: string
) => {
  if (!probation) return { approverType: approver, approverPermission: permission };
  if (!probation.permission) return null;
  return { approverType: 'PERMISSION', approverPermission: probation.permission };
};
