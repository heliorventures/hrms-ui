export type RefundSettlement = {
  settlementId: string;
  amountMinor: string;
  reversedMinor: string;
  paymentReference: string;
};

export type RefundCandidate = {
  correctionId: string;
  liabilityId: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  amountMinor: string;
  outstandingMinor: string;
  availableMinor: string;
  settlements: RefundSettlement[];
};

export type RefundForm = {
  selected: string;
  settlementId: string;
  mode: 'PAY' | 'RETURN';
  amount: string;
  valueDate: string;
  accountReference: string;
  externalReference: string;
  evidenceReference: string;
  reason: string;
  checked: boolean;
};

export const emptyRefundForm: RefundForm = {
  selected: '',
  settlementId: '',
  mode: 'PAY',
  amount: '',
  valueDate: '',
  accountReference: '',
  externalReference: '',
  evidenceReference: '',
  reason: '',
  checked: false,
};

export const refundInput = (form: RefundForm, candidate: RefundCandidate) => {
  const common = {
    correctionId: candidate.correctionId,
    employeeId: candidate.employeeId,
    amount: form.amount,
    valueDate: form.valueDate,
    externalReference: form.externalReference,
    evidenceReference: form.evidenceReference,
    reason: form.reason,
  };
  if (form.mode === 'PAY') return { ...common, accountReference: form.accountReference };
  const settlement = candidate.settlements.find((item) => item.settlementId === form.settlementId);
  return settlement ? { ...common, settlementId: settlement.settlementId } : null;
};

export const positiveMinor = (input: string): bigint | null => {
  const match = /^(\d{1,15})(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  const [, whole, fraction = ''] = match;
  const amount = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  return amount > 0n ? amount : null;
};

export const refundCapacity = (
  form: RefundForm,
  candidate: RefundCandidate,
  settlement?: RefundSettlement
) => {
  if (form.mode === 'PAY') return BigInt(candidate.availableMinor);
  if (!settlement) return 0n;
  return BigInt(settlement.amountMinor) - BigInt(settlement.reversedMinor);
};

const hasRefundEvidence = (form: RefundForm) =>
  !!form.valueDate &&
  !!form.externalReference.trim() &&
  form.evidenceReference.trim().length >= 3 &&
  form.reason.trim().length >= 5;

const hasRefundRoute = (form: RefundForm, hasSettlement: boolean) =>
  form.mode === 'PAY' ? !!form.accountReference.trim() : hasSettlement;

export const refundReady = (form: RefundForm, capacity: bigint, hasSettlement: boolean) => {
  const entered = positiveMinor(form.amount);
  return (
    form.checked &&
    entered !== null &&
    entered <= capacity &&
    hasRefundEvidence(form) &&
    hasRefundRoute(form, hasSettlement)
  );
};
