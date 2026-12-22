import type { LoanValues } from '../../loans/loanForm';

import { minor, type Candidates } from './fnfModel';

const leaveInputs = (values: LoanValues) => {
  const days = values.days || '0';
  if (!/^\d+(\.[05])?$/.test(days)) throw new Error('Encashment days must be whole or half days.');
  if (values.kind !== 'LEAVE_ENCASHMENT') return { leaveTypeId: null, halfDays: 0 };
  return { leaveTypeId: values.leaveType || null, halfDays: Number(days) * 2 };
};

const noticeInputs = (values: LoanValues) => ({
  waivedNoticeDays: values.kind === 'NOTICE_RECOVERY' ? Number(values.waived || '0') : 0,
  waiverReference: values.waiver || '',
});

const taxInputs = (values: LoanValues, recoveryGross: number) => {
  if (['NOTICE_RECOVERY', 'OTHER_RECOVERY'].includes(values.kind))
    return {
      taxableMinor: 0,
      exemptMinor: recoveryGross,
      withholdingMinor: 0,
      otherSetoff: false,
      loanSetoff: false,
    };
  return {
    taxableMinor: minor(values.taxable || '0'),
    exemptMinor: minor(values.exempt || '0'),
    withholdingMinor: minor(values.withholding || '0'),
    otherSetoff: values.otherSetoff === 'yes',
    loanSetoff: values.loanSetoff === 'yes',
  };
};

const valuationSourceKey = (values: LoanValues) => {
  switch (values.kind) {
    case 'LEAVE_ENCASHMENT':
      return values.leaveType ? `LEAVE:${values.leaveType}` : 'NONE';
    case 'NOTICE_RECOVERY':
      return 'NOTICE';
    case 'GRATUITY':
      return 'GRATUITY';
    default:
      return values.sourceKey && values.sourceKey.trim().toUpperCase();
  }
};

export const valuationExpectedRevision = (values: LoanValues, candidates: Candidates) => {
  const source = valuationSourceKey(values);
  const previous = candidates.valuations.find(
    (row) => row.valuation.kind === values.kind && row.valuation.basis.source_key === source
  );
  return previous?.valuation.revision ?? 0;
};

export const valuationInput = (
  values: LoanValues,
  separationId: string,
  date: string,
  recoveryGross = 0
) => {
  const { kind } = values;
  const leave = leaveInputs(values);
  const rated = ['LEAVE_ENCASHMENT', 'NOTICE_RECOVERY'].includes(kind);
  return {
    separationId,
    kind,
    basisDate: date,
    sourceKey: values.sourceKey || '',
    salaryPayslipId: values.salary || null,
    ...leave,
    ...noticeInputs(values),
    grossMinor: rated ? null : minor(values.gross || ''),
    ...taxInputs(values, recoveryGross),
    assessmentReference: values.assessment,
    sourceEvidence: {
      document_reference: values.document,
      eligibility_decision: values.eligibility,
      formula_reference: values.formula,
    },
    reason: values.reason,
  };
};
