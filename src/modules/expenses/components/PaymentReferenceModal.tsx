import { useEffect, useState } from 'react';

import Button from '../../../components/common/Button';
import FeedbackToast from '../../../components/common/FeedbackToast';
import Input from '../../../components/common/Input';
import Modal from '../../../components/common/Modal';
import { useFeedbackState } from '../../../hooks/useFeedbackState';
import type { ExpenseRow } from '../types';
import { formatCurrency } from '../utils/formatters';
import { paymentEvidence } from '../utils/paymentEvidence';

interface PaymentReferenceModalProps {
  busy: boolean;
  target: ExpenseRow | null;
  onCancel: () => void;
  onConfirm: (paymentReference: string, evidence: ReturnType<typeof paymentEvidence>) => void;
}

const PaymentReferenceModal = ({
  busy,
  target,
  onCancel,
  onConfirm,
}: PaymentReferenceModalProps) => {
  const [paymentReference, setPaymentReference] = useState('');
  const [amount, setAmount] = useState('');
  const [valueDate, setValueDate] = useState('');
  const [evidenceReference, setEvidenceReference] = useState('');
  const [error, setError] = useFeedbackState<string | null>(null, 'error');

  useEffect(() => {
    if (!target) return;
    setPaymentReference('');
    setAmount('');setValueDate('');setEvidenceReference('');
    setError(null);
  }, [target, setError]);

  const submit = () => {
    const trimmed = paymentReference.trim();
    if (!trimmed) {
      setError('Payment reference is required before marking an expense as paid.');
      return;
    }
    try { onConfirm(trimmed, paymentEvidence(amount,valueDate,evidenceReference)); }
    catch(cause) { setError(cause instanceof Error ? cause.message : 'Review the actual payment evidence.'); }
  };

  return (
    <Modal isOpen={target !== null} onClose={onCancel} title="Record expense payment">
      {target ? (
        <div className="space-y-4">
          {error ? (
            <FeedbackToast variant={'error'} messageKey={error}>
              {error}
            </FeedbackToast>
          ) : null}
          <p className="text-sm text-gray-700 dark:text-gray-300">
            Record payment for{' '}
            <strong>
              {formatCurrency(target.approvedAmount ?? target.amount, target.currency)}
            </strong>
            .
          </p>
          <p className="text-sm">Record the observed cash amount. Partial payments retain the unpaid balance. Claims transferred to payroll are settled through their generated payable.</p>
          <Input label="Observed payment amount" inputMode="decimal" value={amount} onChange={(event)=>setAmount(event.target.value)} required fullWidth />
          <Input label="Actual value date" type="date" value={valueDate} onChange={(event)=>setValueDate(event.target.value)} required fullWidth />
          <Input label="Payment evidence reference" value={evidenceReference} onChange={(event)=>setEvidenceReference(event.target.value)} required fullWidth />
          <Input
            label="Payment Reference"
            value={paymentReference}
            onChange={(event) => {
              setError(null);
              setPaymentReference(event.target.value);
            }}
            fullWidth
            placeholder="UTR, bank reference, or payout batch ID"
            required
          />
          <div className="flex gap-3">
            <Button type="button" variant="primary" disabled={busy} onClick={submit}>
              {busy ? 'Saving...' : 'Record observed cash'}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
};

export default PaymentReferenceModal;
