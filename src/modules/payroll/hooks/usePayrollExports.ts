import type { GraphQLClient } from 'graphql-request';
import { useCallback, useState } from 'react';

import {
  IndiaEpfMonthlyEcrPrepStubCsvDocument,
  IndiaForm16PartBFyPrepStubCsvDocument,
  IndiaForm24qSalaryPaymentMonthlyStubCsvDocument,
  IndiaFyPayrollEmployeeTotalsCsvDocument,
  IndiaFyQuarterPayrollEmployeeTotalsCsvDocument,
  IndiaPfEsiMonthlySummaryCsvDocument,
  IndiaTdsMonthlySummaryCsvDocument,
} from '../../../api/graphql/graphql';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import { downloadCsv, monthToken } from '../payrollCsvDownload';
import { indiaFyStartYearFromDate } from '../utils/indiaFy';

import { usePayrollExportStatus } from './usePayrollExportStatus';

export type MonthlyPayrollExportKey = 'tds' | 'pfEsi' | 'form24q' | 'epfEcr';
export type FyPayrollExportKey = 'fyTotals' | 'fyQuarterTotals' | 'form16';

export function usePayrollExports(
  client: GraphQLClient,
  { enabled, ownerKey }: { enabled: boolean; ownerKey: string }
) {
  const [month, setMonth] = useState(() => new Date().getMonth() + 1);
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [fyStartYear, setFyStartYear] = useState(() => indiaFyStartYearFromDate());
  const [fyQuarter, setFyQuarter] = useState(1);
  const { monthlyStatus, fyStatus, updateMonthlyStatus, updateFyStatus } = usePayrollExportStatus(
    enabled,
    ownerKey
  );

  const setLatestCyclePeriod = useCallback((cycle?: { month: number; year: number } | null) => {
    if (!cycle) return;
    setMonth(cycle.month);
    setYear(cycle.year);
  }, []);

  const downloadMonthly = useCallback(
    async (key: MonthlyPayrollExportKey) => {
      if (!enabled) return;
      updateMonthlyStatus(key, true, null);
      try {
        const token = monthToken(month);
        if (key === 'tds') {
          const res = await client.request<{ indiaTdsMonthlySummaryCsv: string }>(
            IndiaTdsMonthlySummaryCsvDocument,
            { month, year }
          );
          downloadCsv(`india-tds-summary-${year}-${token}.csv`, res.indiaTdsMonthlySummaryCsv);
        } else if (key === 'pfEsi') {
          const res = await client.request<{ indiaPfEsiMonthlySummaryCsv: string }>(
            IndiaPfEsiMonthlySummaryCsvDocument,
            { month, year }
          );
          downloadCsv(`india-pf-esi-summary-${year}-${token}.csv`, res.indiaPfEsiMonthlySummaryCsv);
        } else if (key === 'form24q') {
          const res = await client.request(IndiaForm24qSalaryPaymentMonthlyStubCsvDocument, {
            month,
            year,
          });
          downloadCsv(
            `india-form24q-salary-month-stub-${year}-${token}.csv`,
            res.indiaForm24QSalaryPaymentMonthlyStubCsv
          );
        } else {
          const res = await client.request<{ indiaEpfMonthlyEcrPrepStubCsv: string }>(
            IndiaEpfMonthlyEcrPrepStubCsvDocument,
            { month, year }
          );
          downloadCsv(
            `india-epf-ecr-prep-stub-${year}-${token}.csv`,
            res.indiaEpfMonthlyEcrPrepStubCsv
          );
        }
        updateMonthlyStatus(key, false, null);
      } catch (err) {
        updateMonthlyStatus(key, false, graphQlUserMessage(err));
      }
    },
    [client, enabled, month, updateMonthlyStatus, year]
  );

  const downloadFy = useCallback(
    async (key: FyPayrollExportKey) => {
      if (!enabled) return;
      updateFyStatus(key, true, null);
      try {
        if (key === 'fyTotals') {
          const res = await client.request<{ indiaFyPayrollEmployeeTotalsCsv: string }>(
            IndiaFyPayrollEmployeeTotalsCsvDocument,
            { fyStartYear }
          );
          downloadCsv(
            `india-fy-employee-payroll-totals-FY${fyStartYear}-${fyStartYear + 1}.csv`,
            res.indiaFyPayrollEmployeeTotalsCsv
          );
        } else if (key === 'fyQuarterTotals') {
          const res = await client.request<{ indiaFyQuarterPayrollEmployeeTotalsCsv: string }>(
            IndiaFyQuarterPayrollEmployeeTotalsCsvDocument,
            { fyStartYear, quarter: fyQuarter }
          );
          downloadCsv(
            `india-fy${fyStartYear}-Q${fyQuarter}-employee-payroll-totals.csv`,
            res.indiaFyQuarterPayrollEmployeeTotalsCsv
          );
        } else {
          const res = await client.request<{ indiaForm16PartBFyPrepStubCsv: string }>(
            IndiaForm16PartBFyPrepStubCsvDocument,
            { fyStartYear }
          );
          downloadCsv(
            `india-form16-partb-fy-prep-stub-FY${fyStartYear}-${fyStartYear + 1}.csv`,
            res.indiaForm16PartBFyPrepStubCsv
          );
        }
        updateFyStatus(key, false, null);
      } catch (err) {
        updateFyStatus(key, false, graphQlUserMessage(err));
      }
    },
    [client, enabled, fyQuarter, fyStartYear, updateFyStatus]
  );

  return {
    month,
    setMonth,
    year,
    setYear,
    fyStartYear,
    setFyStartYear,
    fyQuarter,
    setFyQuarter,
    setLatestCyclePeriod,
    monthlyStatus,
    fyStatus,
    downloadMonthly,
    downloadFy,
  };
}
