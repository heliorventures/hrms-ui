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
    "query BankFileTemplates {\n  bankFileTemplates\n}\n\nquery SalaryBankTemplates {\n  salaryBankTemplates\n}\n\nquery SalaryBankCandidates($month: Int!, $year: Int!, $after: UUID) {\n  salaryBankCandidates(month: $month, year: $year, after: $after)\n}\n\nquery SalaryBankBatches($month: Int!, $year: Int!, $after: String) {\n  salaryBankBatches(month: $month, year: $year, after: $after)\n}\n\nquery SalaryBankBatch($batchId: UUID!) {\n  salaryBankBatch(batchId: $batchId)\n}\n\nmutation SaveBankFileTemplate($input: JSON!) {\n  saveBankFileTemplate(input: $input)\n}\n\nmutation PrepareSalaryBankBatch($input: JSON!) {\n  prepareSalaryBankBatch(input: $input)\n}\n\nmutation ExportSalaryBankBatch($batchId: UUID!, $requestId: UUID!) {\n  exportSalaryBankBatch(batchId: $batchId, requestId: $requestId)\n}\n\nmutation ReconcileSalaryBankBatch($input: JSON!) {\n  reconcileSalaryBankBatch(input: $input)\n}\n\nquery FnfCashCandidates($after: UUID, $first: Int!, $fnfId: UUID) {\n  fnfCashCandidates(after: $after, first: $first, fnfId: $fnfId)\n}\n\nmutation RecordFnfCash($input: JSON!) {\n  recordFnfCash(input: $input)\n}\n\nquery FnfCashReturnCandidates($after: UUID, $first: Int!, $fnfId: UUID) {\n  fnfCashReturnCandidates(after: $after, first: $first, fnfId: $fnfId)\n}\n\nmutation ReturnFnfCashSettlement($input: JSON!) {\n  returnFnfCashSettlement(input: $input)\n}\n\nquery SalaryPaymentRefundCandidates($after: UUID, $first: Int!) {\n  salaryPaymentRefundCandidates(after: $after, first: $first)\n}\n\nmutation SettleSalaryPaymentRefund($input: JSON!) {\n  settleSalaryPaymentRefund(input: $input)\n}\n\nmutation ReturnSalaryPaymentRefund($input: JSON!) {\n  returnSalaryPaymentRefund(input: $input)\n}\n\nmutation ReturnSalaryBankSettlement($input: JSON!) {\n  returnSalaryBankSettlement(input: $input)\n}": typeof types.BankFileTemplatesDocument,
};
const documents: Documents = {
    "query BankFileTemplates {\n  bankFileTemplates\n}\n\nquery SalaryBankTemplates {\n  salaryBankTemplates\n}\n\nquery SalaryBankCandidates($month: Int!, $year: Int!, $after: UUID) {\n  salaryBankCandidates(month: $month, year: $year, after: $after)\n}\n\nquery SalaryBankBatches($month: Int!, $year: Int!, $after: String) {\n  salaryBankBatches(month: $month, year: $year, after: $after)\n}\n\nquery SalaryBankBatch($batchId: UUID!) {\n  salaryBankBatch(batchId: $batchId)\n}\n\nmutation SaveBankFileTemplate($input: JSON!) {\n  saveBankFileTemplate(input: $input)\n}\n\nmutation PrepareSalaryBankBatch($input: JSON!) {\n  prepareSalaryBankBatch(input: $input)\n}\n\nmutation ExportSalaryBankBatch($batchId: UUID!, $requestId: UUID!) {\n  exportSalaryBankBatch(batchId: $batchId, requestId: $requestId)\n}\n\nmutation ReconcileSalaryBankBatch($input: JSON!) {\n  reconcileSalaryBankBatch(input: $input)\n}\n\nquery FnfCashCandidates($after: UUID, $first: Int!, $fnfId: UUID) {\n  fnfCashCandidates(after: $after, first: $first, fnfId: $fnfId)\n}\n\nmutation RecordFnfCash($input: JSON!) {\n  recordFnfCash(input: $input)\n}\n\nquery FnfCashReturnCandidates($after: UUID, $first: Int!, $fnfId: UUID) {\n  fnfCashReturnCandidates(after: $after, first: $first, fnfId: $fnfId)\n}\n\nmutation ReturnFnfCashSettlement($input: JSON!) {\n  returnFnfCashSettlement(input: $input)\n}\n\nquery SalaryPaymentRefundCandidates($after: UUID, $first: Int!) {\n  salaryPaymentRefundCandidates(after: $after, first: $first)\n}\n\nmutation SettleSalaryPaymentRefund($input: JSON!) {\n  settleSalaryPaymentRefund(input: $input)\n}\n\nmutation ReturnSalaryPaymentRefund($input: JSON!) {\n  returnSalaryPaymentRefund(input: $input)\n}\n\nmutation ReturnSalaryBankSettlement($input: JSON!) {\n  returnSalaryBankSettlement(input: $input)\n}": types.BankFileTemplatesDocument,
};

/**
 * The bankPaymentsGraphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 *
 *
 * @example
 * ```ts
 * const query = bankPaymentsGraphql(`query GetUser($id: ID!) { user(id: $id) { name } }`);
 * ```
 *
 * The query argument is unknown!
 * Please regenerate the types.
 */
export function bankPaymentsGraphql(source: string): unknown;

/**
 * The bankPaymentsGraphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function bankPaymentsGraphql(source: "query BankFileTemplates {\n  bankFileTemplates\n}\n\nquery SalaryBankTemplates {\n  salaryBankTemplates\n}\n\nquery SalaryBankCandidates($month: Int!, $year: Int!, $after: UUID) {\n  salaryBankCandidates(month: $month, year: $year, after: $after)\n}\n\nquery SalaryBankBatches($month: Int!, $year: Int!, $after: String) {\n  salaryBankBatches(month: $month, year: $year, after: $after)\n}\n\nquery SalaryBankBatch($batchId: UUID!) {\n  salaryBankBatch(batchId: $batchId)\n}\n\nmutation SaveBankFileTemplate($input: JSON!) {\n  saveBankFileTemplate(input: $input)\n}\n\nmutation PrepareSalaryBankBatch($input: JSON!) {\n  prepareSalaryBankBatch(input: $input)\n}\n\nmutation ExportSalaryBankBatch($batchId: UUID!, $requestId: UUID!) {\n  exportSalaryBankBatch(batchId: $batchId, requestId: $requestId)\n}\n\nmutation ReconcileSalaryBankBatch($input: JSON!) {\n  reconcileSalaryBankBatch(input: $input)\n}\n\nquery FnfCashCandidates($after: UUID, $first: Int!, $fnfId: UUID) {\n  fnfCashCandidates(after: $after, first: $first, fnfId: $fnfId)\n}\n\nmutation RecordFnfCash($input: JSON!) {\n  recordFnfCash(input: $input)\n}\n\nquery FnfCashReturnCandidates($after: UUID, $first: Int!, $fnfId: UUID) {\n  fnfCashReturnCandidates(after: $after, first: $first, fnfId: $fnfId)\n}\n\nmutation ReturnFnfCashSettlement($input: JSON!) {\n  returnFnfCashSettlement(input: $input)\n}\n\nquery SalaryPaymentRefundCandidates($after: UUID, $first: Int!) {\n  salaryPaymentRefundCandidates(after: $after, first: $first)\n}\n\nmutation SettleSalaryPaymentRefund($input: JSON!) {\n  settleSalaryPaymentRefund(input: $input)\n}\n\nmutation ReturnSalaryPaymentRefund($input: JSON!) {\n  returnSalaryPaymentRefund(input: $input)\n}\n\nmutation ReturnSalaryBankSettlement($input: JSON!) {\n  returnSalaryBankSettlement(input: $input)\n}"): (typeof documents)["query BankFileTemplates {\n  bankFileTemplates\n}\n\nquery SalaryBankTemplates {\n  salaryBankTemplates\n}\n\nquery SalaryBankCandidates($month: Int!, $year: Int!, $after: UUID) {\n  salaryBankCandidates(month: $month, year: $year, after: $after)\n}\n\nquery SalaryBankBatches($month: Int!, $year: Int!, $after: String) {\n  salaryBankBatches(month: $month, year: $year, after: $after)\n}\n\nquery SalaryBankBatch($batchId: UUID!) {\n  salaryBankBatch(batchId: $batchId)\n}\n\nmutation SaveBankFileTemplate($input: JSON!) {\n  saveBankFileTemplate(input: $input)\n}\n\nmutation PrepareSalaryBankBatch($input: JSON!) {\n  prepareSalaryBankBatch(input: $input)\n}\n\nmutation ExportSalaryBankBatch($batchId: UUID!, $requestId: UUID!) {\n  exportSalaryBankBatch(batchId: $batchId, requestId: $requestId)\n}\n\nmutation ReconcileSalaryBankBatch($input: JSON!) {\n  reconcileSalaryBankBatch(input: $input)\n}\n\nquery FnfCashCandidates($after: UUID, $first: Int!, $fnfId: UUID) {\n  fnfCashCandidates(after: $after, first: $first, fnfId: $fnfId)\n}\n\nmutation RecordFnfCash($input: JSON!) {\n  recordFnfCash(input: $input)\n}\n\nquery FnfCashReturnCandidates($after: UUID, $first: Int!, $fnfId: UUID) {\n  fnfCashReturnCandidates(after: $after, first: $first, fnfId: $fnfId)\n}\n\nmutation ReturnFnfCashSettlement($input: JSON!) {\n  returnFnfCashSettlement(input: $input)\n}\n\nquery SalaryPaymentRefundCandidates($after: UUID, $first: Int!) {\n  salaryPaymentRefundCandidates(after: $after, first: $first)\n}\n\nmutation SettleSalaryPaymentRefund($input: JSON!) {\n  settleSalaryPaymentRefund(input: $input)\n}\n\nmutation ReturnSalaryPaymentRefund($input: JSON!) {\n  returnSalaryPaymentRefund(input: $input)\n}\n\nmutation ReturnSalaryBankSettlement($input: JSON!) {\n  returnSalaryBankSettlement(input: $input)\n}"];

export function bankPaymentsGraphql(source: string) {
  return (documents as any)[source] ?? {};
}

export type DocumentType<TDocumentNode extends DocumentNode<any, any>> = TDocumentNode extends DocumentNode<  infer TType,  any>  ? TType  : never;