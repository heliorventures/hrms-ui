/* eslint-disable */
import * as types from './graphql';
import type { TypedDocumentNode as DocumentNode } from '@graphql-typed-document-node/core';

/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "fragment CompanyEmailSettingsFields on EmailSettingsPublic {\n  id\n  version\n  enabled\n  smtpHost\n  smtpPort\n  tlsMode\n  senderName\n  senderEmail\n  accountEmail\n  credentialPresent\n  categories {\n    leave\n    approval\n    payslip\n    missedPunchOut\n  }\n}\n\nquery CompanyEmailSettings {\n  emailSettings {\n    ...CompanyEmailSettingsFields\n  }\n}\n\nmutation SaveCompanyEmailSettings($input: SaveEmailSettingsInput!) {\n  saveEmailSettings(input: $input) {\n    ...CompanyEmailSettingsFields\n  }\n}\n\nmutation SendCompanyEmailSettingsTest($expectedVersion: Int!) {\n  sendEmailSettingsTest(expectedVersion: $expectedVersion) {\n    id\n    state\n    code\n  }\n}\n\nquery CompanyEmailSettingsTest($id: UUID!) {\n  emailSettingsTest(id: $id) {\n    id\n    state\n    code\n  }\n}": typeof types.CompanyEmailSettingsFieldsFragmentDoc,
};
const documents: Documents = {
    "fragment CompanyEmailSettingsFields on EmailSettingsPublic {\n  id\n  version\n  enabled\n  smtpHost\n  smtpPort\n  tlsMode\n  senderName\n  senderEmail\n  accountEmail\n  credentialPresent\n  categories {\n    leave\n    approval\n    payslip\n    missedPunchOut\n  }\n}\n\nquery CompanyEmailSettings {\n  emailSettings {\n    ...CompanyEmailSettingsFields\n  }\n}\n\nmutation SaveCompanyEmailSettings($input: SaveEmailSettingsInput!) {\n  saveEmailSettings(input: $input) {\n    ...CompanyEmailSettingsFields\n  }\n}\n\nmutation SendCompanyEmailSettingsTest($expectedVersion: Int!) {\n  sendEmailSettingsTest(expectedVersion: $expectedVersion) {\n    id\n    state\n    code\n  }\n}\n\nquery CompanyEmailSettingsTest($id: UUID!) {\n  emailSettingsTest(id: $id) {\n    id\n    state\n    code\n  }\n}": types.CompanyEmailSettingsFieldsFragmentDoc,
};

/**
 * The notificationGraphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = notificationGraphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function notificationGraphql(source: string): unknown;

/**
 * The notificationGraphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function notificationGraphql(source: "fragment CompanyEmailSettingsFields on EmailSettingsPublic {\n  id\n  version\n  enabled\n  smtpHost\n  smtpPort\n  tlsMode\n  senderName\n  senderEmail\n  accountEmail\n  credentialPresent\n  categories {\n    leave\n    approval\n    payslip\n    missedPunchOut\n  }\n}\n\nquery CompanyEmailSettings {\n  emailSettings {\n    ...CompanyEmailSettingsFields\n  }\n}\n\nmutation SaveCompanyEmailSettings($input: SaveEmailSettingsInput!) {\n  saveEmailSettings(input: $input) {\n    ...CompanyEmailSettingsFields\n  }\n}\n\nmutation SendCompanyEmailSettingsTest($expectedVersion: Int!) {\n  sendEmailSettingsTest(expectedVersion: $expectedVersion) {\n    id\n    state\n    code\n  }\n}\n\nquery CompanyEmailSettingsTest($id: UUID!) {\n  emailSettingsTest(id: $id) {\n    id\n    state\n    code\n  }\n}"): (typeof documents)["fragment CompanyEmailSettingsFields on EmailSettingsPublic {\n  id\n  version\n  enabled\n  smtpHost\n  smtpPort\n  tlsMode\n  senderName\n  senderEmail\n  accountEmail\n  credentialPresent\n  categories {\n    leave\n    approval\n    payslip\n    missedPunchOut\n  }\n}\n\nquery CompanyEmailSettings {\n  emailSettings {\n    ...CompanyEmailSettingsFields\n  }\n}\n\nmutation SaveCompanyEmailSettings($input: SaveEmailSettingsInput!) {\n  saveEmailSettings(input: $input) {\n    ...CompanyEmailSettingsFields\n  }\n}\n\nmutation SendCompanyEmailSettingsTest($expectedVersion: Int!) {\n  sendEmailSettingsTest(expectedVersion: $expectedVersion) {\n    id\n    state\n    code\n  }\n}\n\nquery CompanyEmailSettingsTest($id: UUID!) {\n  emailSettingsTest(id: $id) {\n    id\n    state\n    code\n  }\n}"];

export function notificationGraphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;