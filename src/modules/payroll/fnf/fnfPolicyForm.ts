import type { LoanValues } from '../../loans/loanForm';

export type FnfPolicyData = {
  latestRevision: number;
  leaveTypes: { id: string; name: string }[];
  policy: { revision: number } | null;
};

export const emptyFnfPolicy = (): LoanValues => ({
  notice: 'RESIGNATION_DATE',
  other: 'no',
  loan: 'no',
  leave: '',
});

export const fnfPolicyInput = (values: LoanValues, current: FnfPolicyData | null, date: string) => {
  if (!current) throw new Error('Load the current policy revision before publishing.');
  if (!/^\d+$/.test(values.divisor) || !/^\d+(\.[05])?$/.test(values.cap))
    throw new Error('Enter an exact positive day divisor and whole/half-day encashment cap.');
  return {
    expectedRevision: current.latestRevision,
    effectiveFrom: date,
    definition: {
      salaryBasis: 'FROZEN_LWP_BASIS',
      divisorDays: Number(values.divisor),
      rounding: 'HALF_UP',
      encashableLeaveTypes: values.leave.split(',').filter(Boolean),
      encashmentCapHalfDays: Number(values.cap) * 2,
      noticeStart: values.notice,
      recoveryOrder: 'OTHER_THEN_LOANS',
      allowOtherSetoff: values.other === 'yes',
      allowLoanSetoff: values.loan === 'yes',
    },
    policyReference: values.policyRef,
    legalReference: values.legalRef,
    reason: values.reason,
  };
};
