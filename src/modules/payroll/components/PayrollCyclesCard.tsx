import { useState } from 'react';

import Badge from '../../../components/common/Badge';
import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import FeedbackToast from '../../../components/common/FeedbackToast';
import Table from '../../../components/common/Table';
import { formatPayrollPaymentDate, formatPayrollPeriod } from '../payrollFormatters';
import type { PayrollCycleFormState, PayrollCycleRow } from '../payrollTypes';

import NewPayrollCycleForm from './NewPayrollCycleForm';

interface PayrollCyclesCardProps {
  rows: PayrollCycleRow[];
  form: PayrollCycleFormState;
  loading: boolean;
  createBusy: boolean;
  createError: string | null;
  createOk: string | null;
  runBusy: string | null;
  runError: string | null;
  runOk: string | null;
  onChange: (field: keyof PayrollCycleFormState, value: string | number) => void;
  onCreate: () => void;
  onRun: (payrollCycleId: string) => void;
  onCalculate?: (payrollCycleId: string) => void;
  onRepairDate?: (payrollCycleId: string, date: string) => void;
  canPrepare?: boolean;
}

const UndatedCycle = ({
  cycleId,
  busy,
  onRepairDate,
}: {
  cycleId: string;
  busy: boolean;
  onRepairDate: (cycleId: string, date: string) => void;
}) => {
  const [date, setDate] = useState('');
  return (
    <div className="flex gap-2">
      <label>
        Payment date
        <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      </label>
      <Button type="button" disabled={busy || !date} onClick={() => onRepairDate(cycleId, date)}>
        Set payment date
      </Button>
    </div>
  );
};

const PayrollCyclesCard = ({
  rows,
  form,
  loading,
  createBusy,
  createError,
  createOk,
  runBusy,
  runError,
  runOk,
  onChange,
  onCreate,
  onRun,
  onCalculate,
  onRepairDate,
  canPrepare,
}: PayrollCyclesCardProps) => (
  <Card title="Payroll Cycles">
    <NewPayrollCycleForm {...{ form, createBusy, createError, createOk, onChange, onCreate }} />
    {runError && (
      <FeedbackToast variant={'error'} messageKey={runError}>
        {runError}
      </FeedbackToast>
    )}
    {runOk && !runError && (
      <FeedbackToast variant={'success'} messageKey={runOk}>
        {runOk}
      </FeedbackToast>
    )}
    <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
      Calculate a draft, review the stored muster, submit and approve the revision, then generate
      payslips.
    </p>
    <Table
      data={rows}
      loading={loading}
      loadingMessage="Loading Payroll Cycles..."
      emptyMessage="No Payroll Cycles Found."
      keyExtractor={(row) => row.id}
      columns={[
        { key: 'name', label: 'Cycle', render: (row: PayrollCycleRow) => row.name },
        {
          key: 'month',
          label: 'Period',
          render: (row: PayrollCycleRow) => formatPayrollPeriod(row),
        },
        {
          key: 'status',
          label: 'Status',
          render: (row: PayrollCycleRow) => <Badge variant="info">{row.status}</Badge>,
        },
        {
          key: 'paymentDate',
          label: 'Payment Date',
          render: (row: PayrollCycleRow) => formatPayrollPaymentDate(row.paymentDate),
        },
        {
          key: 'actions',
          label: 'Review',
          render: (row: PayrollCycleRow) =>
            row.status.toUpperCase() === 'DRAFT' ? (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={runBusy === row.id}
                  onClick={() => onRun(row.id)}
                >
                  Open stored muster
                </Button>
                {canPrepare && onCalculate && (
                  <Button
                    variant="outline"
                    disabled={Boolean(runBusy)}
                    onClick={() => onCalculate(row.id)}
                  >
                    Calculate draft
                  </Button>
                )}
                {canPrepare && onRepairDate && !row.paymentDate && (
                  <UndatedCycle cycleId={row.id} busy={Boolean(runBusy)} onRepairDate={onRepairDate} />
                )}
              </div>
            ) : (
              '—'
            ),
        },
      ]}
    />
  </Card>
);

export default PayrollCyclesCard;
