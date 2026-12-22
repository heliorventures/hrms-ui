import type { GraphQLClient } from 'graphql-request';

import FACTS from '../../../../api/documents/probationAdmissionFacts.graphql?raw';
import PREVIEW from '../../../../api/documents/probationAdmissionFactsPreview.graphql?raw';
import REVIEW from '../../../../api/documents/reviewProbationAdmissionFacts.graphql?raw';

export type AdmissionFacts = {
  admissionId: string;
  employeeRevision: number;
  factsRevision: number;
  caseRevision: number | null;
  dateOfJoining: string;
  employmentType: string | null;
  currentResult: string;
  policyId: string;
  policyVersion: number;
  applicabilityMode: string;
  employmentTypes: string[];
  joiningDateLocked: boolean;
};
export type AdmissionPreview = {
  admissionId: string;
  employeeRevision: number;
  factsRevision: number;
  caseRevision: number | null;
  policyId: string;
  policyVersion: number;
  applicabilityMode: string;
  employmentTypes: string[];
  currentDateOfJoining: string;
  currentEmploymentType: string | null;
  currentResult: string;
  proposedRequired: boolean;
  baselineEligibleFrom: string | null;
  retainedEligibleFrom: string | null;
  requiredRetained: boolean;
  joiningDateLocked: boolean;
};
export type AdmissionCorrectionInput = {
  employeeId: string;
  expectedEmployeeRevision: number;
  expectedFactsRevision: number;
  expectedAdmissionId: string;
  expectedCaseRevision: number | null;
  dateOfJoining: string;
  employmentType: string | null;
};
export async function loadAdmissionFacts(client: GraphQLClient, employeeId: string) {
  const result = await client.request<{ probationAdmissionFacts: AdmissionFacts | null }>(FACTS, {
    employeeId,
  });
  return result.probationAdmissionFacts;
}
export async function previewAdmissionFacts(
  client: GraphQLClient,
  input: AdmissionCorrectionInput
) {
  const result = await client.request<{ probationAdmissionFactsPreview: AdmissionPreview }>(
    PREVIEW,
    { input }
  );
  const value = result.probationAdmissionFactsPreview;
  if (
    value.admissionId !== input.expectedAdmissionId ||
    value.employeeRevision !== input.expectedEmployeeRevision ||
    value.factsRevision !== input.expectedFactsRevision ||
    value.caseRevision !== input.expectedCaseRevision
  ) {
    throw new Error('Probation facts changed. Reload the employee before reviewing again.');
  }
  return value;
}
export async function reviewAdmissionFacts(
  client: GraphQLClient,
  input: AdmissionCorrectionInput,
  reason: string,
  acknowledged: boolean
) {
  await client.request(REVIEW, {
    input: { ...input, reason: reason.trim(), acknowledgeRequiredRetained: acknowledged },
  });
}
