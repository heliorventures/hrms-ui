import type { GraphQLClient } from 'graphql-request';
import { useState } from 'react';

import {
  ReturnSalaryPaymentRefundDocument,
  SettleSalaryPaymentRefundDocument,
} from '../../../api/bank-payments/graphql';
import { useBankCommand } from '../bank/useBankCommand';

import { emptyRefundForm, refundInput, type RefundForm } from './refundModel';
import { useRefundCandidates } from './useRefundCandidates';

export const useSalaryPaymentRefund = (client: GraphQLClient) => {
  const list = useRefundCandidates(client);
  const command = useBankCommand();
  const [form, setForm] = useState(emptyRefundForm);
  const [notice, setNotice] = useState('');
  const candidate = list.items.find((item) => item.correctionId === form.selected);
  const settlement = candidate?.settlements.find((item) => item.settlementId === form.settlementId);
  const change = <K extends keyof RefundForm>(field: K, value: RefundForm[K]) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
      checked: field === 'checked' ? Boolean(value) : false,
    }));
  };
  const select = (selected: string) =>
    setForm((previous) => ({ ...previous, selected, settlementId: '', checked: false }));
  const changeMode = (mode: RefundForm['mode']) =>
    setForm((previous) => ({ ...previous, mode, settlementId: '', checked: false }));
  const save = () => {
    if (!candidate || !form.checked || list.loading) return;
    const input = refundInput(form, candidate);
    if (!input) return;
    const isCurrent = list.scope.capture();
    void command.run(
      { mode: form.mode, input },
      (commandKey) =>
        client.request(
          form.mode === 'PAY'
            ? SettleSalaryPaymentRefundDocument
            : ReturnSalaryPaymentRefundDocument,
          { input: { ...input, commandKey } }
        ),
      () => {
        if (!isCurrent()) return;
        setNotice(form.mode === 'PAY' ? 'Refund payment recorded.' : 'Refund return recorded.');
        setForm(emptyRefundForm);
        list.refresh();
      }
    );
  };
  return { list, command, form, notice, candidate, settlement, change, select, changeMode, save };
};
