/* eslint-disable */
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';
export type EmailCategoriesInput = {
  approval: boolean;
  leave: boolean;
  missedPunchOut: boolean;
  payslip: boolean;
};

export type EmailCredentialAction =
  | 'CLEAR'
  | 'PRESERVE'
  | 'REPLACE';

export type EmailTestState =
  | 'ACCEPTED'
  | 'FAILED'
  | 'QUEUED'
  | 'SKIPPED'
  | 'UNCERTAIN';

export type SaveEmailSettingsInput = {
  accountEmail: string;
  categories: EmailCategoriesInput;
  credentialAction: EmailCredentialAction;
  credentialValue?: string | null | undefined;
  enabled: boolean;
  expectedVersion: number;
  senderEmail: string;
  senderName: string;
  smtpHost: string;
  smtpPort: number;
};

export type CompanyEmailSettingsFieldsFragment = { id: string, version: number, enabled: boolean, smtpHost: string, smtpPort: number, tlsMode: string, senderName: string, senderEmail: string, accountEmail: string, credentialPresent: boolean, categories: { leave: boolean, approval: boolean, payslip: boolean, missedPunchOut: boolean } };

export type CompanyEmailSettingsQueryVariables = Exact<{ [key: string]: never; }>;


export type CompanyEmailSettingsQuery = { emailSettings: { id: string, version: number, enabled: boolean, smtpHost: string, smtpPort: number, tlsMode: string, senderName: string, senderEmail: string, accountEmail: string, credentialPresent: boolean, categories: { leave: boolean, approval: boolean, payslip: boolean, missedPunchOut: boolean } } };

export type SaveCompanyEmailSettingsMutationVariables = Exact<{
  input: SaveEmailSettingsInput;
}>;


export type SaveCompanyEmailSettingsMutation = { saveEmailSettings: { id: string, version: number, enabled: boolean, smtpHost: string, smtpPort: number, tlsMode: string, senderName: string, senderEmail: string, accountEmail: string, credentialPresent: boolean, categories: { leave: boolean, approval: boolean, payslip: boolean, missedPunchOut: boolean } } };

export type SendCompanyEmailSettingsTestMutationVariables = Exact<{
  expectedVersion: number;
}>;


export type SendCompanyEmailSettingsTestMutation = { sendEmailSettingsTest: { id: string, state: EmailTestState, code: string | null } };

export type CompanyEmailSettingsTestQueryVariables = Exact<{
  id: string;
}>;


export type CompanyEmailSettingsTestQuery = { emailSettingsTest: { id: string, state: EmailTestState, code: string | null } };

export const CompanyEmailSettingsFieldsFragmentDoc = {"kind":"Document","definitions":[{"kind":"FragmentDefinition","name":{"kind":"Name","value":"CompanyEmailSettingsFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"EmailSettingsPublic"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"enabled"}},{"kind":"Field","name":{"kind":"Name","value":"smtpHost"}},{"kind":"Field","name":{"kind":"Name","value":"smtpPort"}},{"kind":"Field","name":{"kind":"Name","value":"tlsMode"}},{"kind":"Field","name":{"kind":"Name","value":"senderName"}},{"kind":"Field","name":{"kind":"Name","value":"senderEmail"}},{"kind":"Field","name":{"kind":"Name","value":"accountEmail"}},{"kind":"Field","name":{"kind":"Name","value":"credentialPresent"}},{"kind":"Field","name":{"kind":"Name","value":"categories"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"leave"}},{"kind":"Field","name":{"kind":"Name","value":"approval"}},{"kind":"Field","name":{"kind":"Name","value":"payslip"}},{"kind":"Field","name":{"kind":"Name","value":"missedPunchOut"}}]}}]}}]} as unknown as DocumentNode<CompanyEmailSettingsFieldsFragment, unknown>;
export const CompanyEmailSettingsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"CompanyEmailSettings"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"emailSettings"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"CompanyEmailSettingsFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"CompanyEmailSettingsFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"EmailSettingsPublic"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"enabled"}},{"kind":"Field","name":{"kind":"Name","value":"smtpHost"}},{"kind":"Field","name":{"kind":"Name","value":"smtpPort"}},{"kind":"Field","name":{"kind":"Name","value":"tlsMode"}},{"kind":"Field","name":{"kind":"Name","value":"senderName"}},{"kind":"Field","name":{"kind":"Name","value":"senderEmail"}},{"kind":"Field","name":{"kind":"Name","value":"accountEmail"}},{"kind":"Field","name":{"kind":"Name","value":"credentialPresent"}},{"kind":"Field","name":{"kind":"Name","value":"categories"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"leave"}},{"kind":"Field","name":{"kind":"Name","value":"approval"}},{"kind":"Field","name":{"kind":"Name","value":"payslip"}},{"kind":"Field","name":{"kind":"Name","value":"missedPunchOut"}}]}}]}}]} as unknown as DocumentNode<CompanyEmailSettingsQuery, CompanyEmailSettingsQueryVariables>;
export const SaveCompanyEmailSettingsDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SaveCompanyEmailSettings"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"input"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"SaveEmailSettingsInput"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"saveEmailSettings"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"input"},"value":{"kind":"Variable","name":{"kind":"Name","value":"input"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"FragmentSpread","name":{"kind":"Name","value":"CompanyEmailSettingsFields"}}]}}]}},{"kind":"FragmentDefinition","name":{"kind":"Name","value":"CompanyEmailSettingsFields"},"typeCondition":{"kind":"NamedType","name":{"kind":"Name","value":"EmailSettingsPublic"}},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"version"}},{"kind":"Field","name":{"kind":"Name","value":"enabled"}},{"kind":"Field","name":{"kind":"Name","value":"smtpHost"}},{"kind":"Field","name":{"kind":"Name","value":"smtpPort"}},{"kind":"Field","name":{"kind":"Name","value":"tlsMode"}},{"kind":"Field","name":{"kind":"Name","value":"senderName"}},{"kind":"Field","name":{"kind":"Name","value":"senderEmail"}},{"kind":"Field","name":{"kind":"Name","value":"accountEmail"}},{"kind":"Field","name":{"kind":"Name","value":"credentialPresent"}},{"kind":"Field","name":{"kind":"Name","value":"categories"},"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"leave"}},{"kind":"Field","name":{"kind":"Name","value":"approval"}},{"kind":"Field","name":{"kind":"Name","value":"payslip"}},{"kind":"Field","name":{"kind":"Name","value":"missedPunchOut"}}]}}]}}]} as unknown as DocumentNode<SaveCompanyEmailSettingsMutation, SaveCompanyEmailSettingsMutationVariables>;
export const SendCompanyEmailSettingsTestDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"mutation","name":{"kind":"Name","value":"SendCompanyEmailSettingsTest"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"expectedVersion"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"Int"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"sendEmailSettingsTest"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"expectedVersion"},"value":{"kind":"Variable","name":{"kind":"Name","value":"expectedVersion"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}}]}}]} as unknown as DocumentNode<SendCompanyEmailSettingsTestMutation, SendCompanyEmailSettingsTestMutationVariables>;
export const CompanyEmailSettingsTestDocument = {"kind":"Document","definitions":[{"kind":"OperationDefinition","operation":"query","name":{"kind":"Name","value":"CompanyEmailSettingsTest"},"variableDefinitions":[{"kind":"VariableDefinition","variable":{"kind":"Variable","name":{"kind":"Name","value":"id"}},"type":{"kind":"NonNullType","type":{"kind":"NamedType","name":{"kind":"Name","value":"UUID"}}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"emailSettingsTest"},"arguments":[{"kind":"Argument","name":{"kind":"Name","value":"id"},"value":{"kind":"Variable","name":{"kind":"Name","value":"id"}}}],"selectionSet":{"kind":"SelectionSet","selections":[{"kind":"Field","name":{"kind":"Name","value":"id"}},{"kind":"Field","name":{"kind":"Name","value":"state"}},{"kind":"Field","name":{"kind":"Name","value":"code"}}]}}]}}]} as unknown as DocumentNode<CompanyEmailSettingsTestQuery, CompanyEmailSettingsTestQueryVariables>;