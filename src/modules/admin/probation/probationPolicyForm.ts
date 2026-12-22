export type ProbationPolicy = {
  version: number;
  durationMonths: number;
  topology: string;
  workflowId: string | null;
  effectiveFrom: string;
  applicabilityMode: string;
  employmentTypes: string[];
};
export type ProbationWorkflow = { id: string; name: string; topology: string };
export const initialPolicyFields = {
  months: '3',
  topology: 'HOD_HR',
  workflowId: '',
  effectiveFrom: '',
  reason: '',
  applicabilityMode: '',
  employmentTypes: '',
};
export type ProbationPolicyFields = typeof initialPolicyFields;
export const policyFields = (policy: ProbationPolicy): ProbationPolicyFields => ({
  months: String(policy.durationMonths),
  topology: policy.topology,
  workflowId: policy.workflowId ?? '',
  effectiveFrom: policy.effectiveFrom,
  reason: '',
  applicabilityMode: policy.applicabilityMode === 'UNCONFIGURED' ? '' : policy.applicabilityMode,
  employmentTypes: policy.employmentTypes.join(', '),
});
export const policyEmploymentTypes = (text: string) => [
  ...new Set(
    text
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)
  ),
];
const employmentTypesError = (text: string): string => {
  const names = policyEmploymentTypes(text);
  if (!names.length) return 'Enter at least one applicable employment type.';
  if (names.length > 100 || names.some((name) => [...name].length > 100))
    return 'Use at most 100 employment types with at most 100 characters in each name.';
  return '';
};
export const policyFieldsError = (fields: ProbationPolicyFields): string => {
  if (!['ALL_NEW_HIRES', 'NO_NEW_HIRES', 'EMPLOYMENT_TYPES'].includes(fields.applicabilityMode))
    return 'Choose which new hires require probation.';
  const typeError =
    fields.applicabilityMode === 'EMPLOYMENT_TYPES'
      ? employmentTypesError(fields.employmentTypes)
      : '';
  if (typeError) return typeError;
  if (fields.applicabilityMode !== 'NO_NEW_HIRES' && !fields.workflowId)
    return 'Select a configured confirmation workflow.';
  if (!fields.effectiveFrom || !fields.reason.trim())
    return 'Enter the effective date and review reason.';
  if ([...fields.reason.trim()].length > 500)
    return 'Use at most 500 characters for the review reason.';
  return '';
};
export const policySaveInput = (fields: ProbationPolicyFields, expectedVersion: number) => ({
  expectedVersion,
  durationMonths: Number(fields.months),
  topology: fields.topology,
  workflowId: fields.applicabilityMode === 'NO_NEW_HIRES' ? null : fields.workflowId,
  effectiveFrom: fields.effectiveFrom,
  reason: fields.reason.trim(),
  applicabilityMode: fields.applicabilityMode,
  employmentTypes:
    fields.applicabilityMode === 'EMPLOYMENT_TYPES'
      ? policyEmploymentTypes(fields.employmentTypes)
      : [],
});
