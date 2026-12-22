import type { GraphQLClient } from 'graphql-request';
import { useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';

import { EmployeePayablesDocument } from '../../../api/graphql/graphql';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

import type { CorrectionCursor } from './LwpCorrectionReview';
import type { LwpProposal } from './LwpProposalRow';
import type { SalaryPaymentRow } from './SalaryPaymentHistory';

export type EmployeePayableLedgerData = {
  liabilities: {
    id: string;
    source_kind: string;
    direction: string;
    amount_minor: number;
    outstanding_minor: number;
    available_minor: number;
  }[];
  salary_payments: SalaryPaymentRow[];
  payslips: { id: string; year: number; month: number }[];
  correction_proposals: LwpProposal[];
  correction_next_cursor?: CorrectionCursor | null;
};

const empty = {
  employee: '',
  ledger: null as EmployeePayableLedgerData | null,
  version: 0,
  message: '',
  busy: false,
};

type CommandState = {
  scope: ReturnType<typeof useAsyncScope>;
  employee: string;
  load: (employee: string) => Promise<void>;
  setState: Dispatch<SetStateAction<typeof empty>>;
};
const createCommand =
  ({ scope, employee, load, setState }: CommandState) =>
  async (work: () => Promise<unknown>) => {
    const request = scope.begin();
    if (!request) return;
    let committed = false;
    setState((prior) => ({ ...prior, busy: true, message: '' }));
    try {
      await work();
      committed = true;
      if (!request.isCurrent()) return;
      await load(employee);
      if (request.isCurrent())
        setState((prior) => ({
          ...prior,
          message: 'Reviewed source evidence saved. Recalculate the affected payroll draft.',
        }));
    } catch (cause) {
      if (request.isCurrent())
        setState((prior) => ({
          ...prior,
          ledger: committed ? null : prior.ledger,
          message: committed
            ? 'Saved successfully, but the ledger could not be refreshed. Select the employee again to view the saved result.'
            : graphQlUserMessage(cause),
        }));
    } finally {
      if (request.isCurrent()) setState((prior) => ({ ...prior, busy: false }));
      request.release();
    }
  };

export const useEmployeePayableLedger = (client: GraphQLClient) => {
  const scope = useAsyncScope(client);
  const [state, setState] = useState(empty);
  const revision = useRef(0);
  useLayoutEffect(() => {
    ++revision.current;
    setState(empty);
  }, [client]);
  const load = async (employee: string) => {
    const current = scope.capture();
    const request = ++revision.current;
    const result = await client.request<{ employeePayables: EmployeePayableLedgerData }>(
      EmployeePayablesDocument,
      { employeeId: employee }
    );
    if (!current() || request !== revision.current) return;
    setState((prior) => ({
      ...prior,
      ledger: result.employeePayables,
      version: prior.version + 1,
    }));
  };
  const select = (employee: string) => {
    ++revision.current;
    setState((prior) => ({ ...prior, employee, ledger: null, message: '' }));
    const current = scope.capture();
    if (!employee) return;
    const pending = load(employee);
    const request = revision.current;
    void pending.catch((cause: unknown) => {
      if (current() && request === revision.current)
        setState((prior) => ({ ...prior, message: graphQlUserMessage(cause) }));
    });
  };
  return {
    ...state,
    select,
    run: createCommand({ scope, employee: state.employee, load, setState }),
  };
};
