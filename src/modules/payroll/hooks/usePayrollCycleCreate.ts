import type { GraphQLClient } from 'graphql-request';
import { useCallback, useEffect, useState } from 'react';

import { CreatePayrollCycleDocument } from '../../../api/graphql/graphql';
import { useFeedbackState } from '../../../hooks/useFeedbackState';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import { defaultCycleName, formatPayrollPeriod } from '../payrollFormatters';
import type { PayrollCycleFormState } from '../payrollTypes';

const now = new Date();

const DEFAULT_CYCLE_FORM: PayrollCycleFormState = {
  newCycleName: defaultCycleName(),
  newCycleMonth: now.getMonth() + 1,
  newCycleYear: now.getFullYear(),
  newCyclePayDate: '',
};

const isValidIsoDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);
const isValidMonth = (value: number) => Number.isInteger(value) && value >= 1 && value <= 12;
const isValidYear = (value: number) => Number.isInteger(value) && value >= 2000 && value <= 2100;

type Params = {
  client: GraphQLClient;
  enabled: boolean;
  ownerKey: string;
  reload: () => Promise<void>;
};

export const usePayrollCycleCreate = ({ client, enabled, ownerKey, reload }: Params) => {
  const [cycleForm, setCycleForm] = useState<PayrollCycleFormState>(DEFAULT_CYCLE_FORM);
  const [createBusy, setCreateBusy] = useState(false);
  const [createError, setCreateError] = useFeedbackState<string | null>(null, 'error');
  const [createOk, setCreateOk] = useState<string | null>(null);
  useEffect(() => {
    setCreateBusy(false);
    setCreateError(null);
    setCreateOk(null);
  }, [enabled, ownerKey, setCreateError]);

  const setCycleField = useCallback(
    (field: keyof PayrollCycleFormState, value: string | number) => {
      setCycleForm((current) => ({ ...current, [field]: value }));
    },
    []
  );

  const createCycle = useCallback(async () => {
    if (!enabled) return;
    setCreateError(null);
    setCreateOk(null);
    const cycleName = cycleForm.newCycleName.trim();
    const cycleMonth = Number(cycleForm.newCycleMonth);
    const cycleYear = Number(cycleForm.newCycleYear);
    if (!cycleName) {
      setCreateError('Cycle name is required.');
      return;
    }
    if (!isValidMonth(cycleMonth)) {
      setCreateError('Payroll month must be between 1 and 12.');
      return;
    }
    if (!isValidYear(cycleYear)) {
      setCreateError('Payroll year must be between 2000 and 2100.');
      return;
    }
    if (!isValidIsoDate(cycleForm.newCyclePayDate)) {
      setCreateError('An explicit payment date is required.');
      return;
    }
    setCreateBusy(true);
    try {
      await client.request(CreatePayrollCycleDocument, {
        input: {
          name: cycleName,
          month: cycleMonth,
          year: cycleYear,
          paymentDate: cycleForm.newCyclePayDate,
        },
      });
      setCreateOk(
        `Draft cycle created for ${formatPayrollPeriod({
          id: '',
          name: '',
          status: 'DRAFT',
          month: cycleMonth,
          year: cycleYear,
        })}.`
      );
      await reload();
    } catch (err) {
      setCreateError(graphQlUserMessage(err));
    } finally {
      setCreateBusy(false);
    }
  }, [client, cycleForm, enabled, reload, setCreateError]);

  return { cycleForm, setCycleField, createCycle, createBusy, createError, createOk };
};
