import type { GraphQLClient } from 'graphql-request';
import { useCallback, useEffect, useState } from 'react';

import { CreatePayrollArrearDocument } from '../../../api/graphql/graphql';
import { useFeedbackState } from '../../../hooks/useFeedbackState';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import type { PayrollArrearFormState, PayrollComplianceFormState } from '../payrollTypes';

import { usePayrollComplianceSave } from './usePayrollComplianceSave';
import { usePayrollCycleCreate } from './usePayrollCycleCreate';
import { usePayrollDraftActions } from './usePayrollDraftActions';

const MONEY_PATTERN = /^(?:\d+|\d+\.\d{1,2}|\.\d{1,2})$/;

const DEFAULT_ARREAR_FORM: PayrollArrearFormState = {
  arrearEmployeeId: '',
  arrearAmount: '',
  arrearReason: '',
};

const parseMoneyInput = (value: string): number => {
  const trimmed = value.trim();
  if (!MONEY_PATTERN.test(trimmed)) return NaN;
  return Number(trimmed);
};

interface PayrollBoardActionsParams {
  client: GraphQLClient;
  complianceForm: PayrollComplianceFormState;
  enabled: boolean;
  complianceReady: boolean;
  ownerKey: string;
  reload: () => Promise<void>;
}

export function usePayrollBoardActions({
  client,
  complianceForm,
  complianceReady,
  enabled,
  ownerKey,
  reload,
}: PayrollBoardActionsParams) {
  const compliance = usePayrollComplianceSave({
    client,
    enabled,
    ownerKey,
    complianceReady,
    complianceForm,
    reload,
  });
  const drafts = usePayrollDraftActions(client, enabled, ownerKey, reload);
  const cycle = usePayrollCycleCreate({ client, enabled, ownerKey, reload });
  const [arrearForm, setArrearForm] = useState<PayrollArrearFormState>(DEFAULT_ARREAR_FORM);
  const [arrearBusy, setArrearBusy] = useState(false);
  const [arrearError, setArrearError] = useFeedbackState<string | null>(null, 'error');
  const [arrearOk, setArrearOk] = useState<string | null>(null);

  useEffect(() => {
    setArrearBusy(false);
    setArrearError(null);
    setArrearOk(null);
  }, [enabled, ownerKey, setArrearError]);

  const setArrearField = useCallback((field: keyof PayrollArrearFormState, value: string) => {
    setArrearForm((current) => ({ ...current, [field]: value }));
  }, []);

  const createArrear = useCallback(async () => {
    if (!enabled) return;
    setArrearError(null);
    setArrearOk(null);
    const employeeId = arrearForm.arrearEmployeeId.trim();
    const amount = parseMoneyInput(arrearForm.arrearAmount);
    const reason = arrearForm.arrearReason.trim();
    if (!employeeId) {
      setArrearError('Select an employee for the arrear.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setArrearError('Arrear amount must be a positive amount with up to 2 decimal places.');
      return;
    }
    if (!reason) {
      setArrearError('Arrear reason is required for payroll audit history.');
      return;
    }
    setArrearBusy(true);
    try {
      await client.request(CreatePayrollArrearDocument, {
        input: {
          employeeId,
          amount: arrearForm.arrearAmount.trim(),
          reason,
        },
      });
      setArrearOk('PENDING arrear saved — it will be paid in the next run with an ARREAR line.');
      setArrearForm((current) => ({ ...current, arrearAmount: '', arrearReason: '' }));
      await reload();
    } catch (err) {
      setArrearError(graphQlUserMessage(err));
    } finally {
      setArrearBusy(false);
    }
  }, [arrearForm, client, enabled, reload, setArrearError]);

  return {
    ...drafts,
    ...cycle,
    arrearForm,
    setArrearField,
    createArrear,
    arrearBusy,
    arrearError,
    arrearOk,
    ...compliance,
  };
}
