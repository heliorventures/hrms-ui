import type { GraphQLClient } from 'graphql-request';

import {
  BankFileTemplatesDocument,
  ExportSalaryBankBatchDocument,
  PrepareSalaryBankBatchDocument,
  ReconcileSalaryBankBatchDocument,
  ReturnSalaryBankSettlementDocument,
  SalaryBankBatchDocument,
  SalaryBankBatchesDocument,
  SalaryBankCandidatesDocument,
  SalaryBankTemplatesDocument,
  SaveBankFileTemplateDocument,
} from '../../../api/bank-payments/graphql';

import type {
  BankTemplate,
  BatchDetail,
  BatchSummary,
  CandidatePage,
  Page,
  TemplateSummary,
} from './bankModel';

export const bankApi = (client: GraphQLClient) => ({
  templates: async () =>
    (await client.request<{ bankFileTemplates: BankTemplate[] }>(BankFileTemplatesDocument))
      .bankFileTemplates,
  availableTemplates: async () =>
    (await client.request<{ salaryBankTemplates: TemplateSummary[] }>(SalaryBankTemplatesDocument))
      .salaryBankTemplates,
  candidates: async (month: number, year: number, after: string | null) =>
    (
      await client.request<{ salaryBankCandidates: CandidatePage }>(SalaryBankCandidatesDocument, {
        month,
        year,
        after,
      })
    ).salaryBankCandidates,
  batches: async (month: number, year: number, after: string | null) =>
    (
      await client.request<{ salaryBankBatches: Page<BatchSummary> }>(SalaryBankBatchesDocument, {
        month,
        year,
        after,
      })
    ).salaryBankBatches,
  detail: async (batchId: string) =>
    (await client.request<{ salaryBankBatch: BatchDetail }>(SalaryBankBatchDocument, { batchId }))
      .salaryBankBatch,
  saveTemplate: async (input: unknown) =>
    (
      await client.request<{
        saveBankFileTemplate: {
          template: BankTemplate;
          acceptedRevision: number;
          replayed: boolean;
        };
      }>(SaveBankFileTemplateDocument, { input })
    ).saveBankFileTemplate,
  prepare: async (input: unknown) =>
    (
      await client.request<{ prepareSalaryBankBatch: BatchDetail }>(
        PrepareSalaryBankBatchDocument,
        { input }
      )
    ).prepareSalaryBankBatch,
  download: async (batchId: string, requestId: string) =>
    (
      await client.request<{ exportSalaryBankBatch: { filename: string; content: string } }>(
        ExportSalaryBankBatchDocument,
        { batchId, requestId }
      )
    ).exportSalaryBankBatch,
  reconcile: async (input: unknown) =>
    (
      await client.request<{
        reconcileSalaryBankBatch: {
          batch: BatchDetail;
          acceptedOutcome: string;
          replayed: boolean;
        };
      }>(ReconcileSalaryBankBatchDocument, { input })
    ).reconcileSalaryBankBatch,
  recordReturn: async (input: unknown) =>
    (
      await client.request<{
        returnSalaryBankSettlement: { batch: BatchDetail; reversalId: string };
      }>(ReturnSalaryBankSettlementDocument, { input })
    ).returnSalaryBankSettlement,
});
export type BankApi = ReturnType<typeof bankApi>;
