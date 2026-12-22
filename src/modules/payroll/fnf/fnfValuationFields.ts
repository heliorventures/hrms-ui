import type { LoanField, LoanValues } from '../../loans/loanForm';

import { label, type Candidates } from './fnfModel';

export const valuationFields = (values: LoanValues, candidates: Candidates): LoanField[] => [
  {
    key: 'kind',
    label: 'Benefit or recovery',
    options: [
      'LEAVE_ENCASHMENT',
      'GRATUITY',
      'BONUS',
      'NOTICE_RECOVERY',
      'OTHER_PAYMENT',
      'OTHER_RECOVERY',
    ].map((value) => ({ value, label: label(value) })),
  },
  {
    key: 'salary',
    label: 'Issued salary basis',
    optional: true,
    options: [
      { value: '', label: 'No rate basis (resolved zero or assessed source)' },
      ...candidates.payrollContext.recentIssuedPayslips.map((slip) => ({
        value: slip.id,
        label: `${slip.year}-${String(slip.month).padStart(2, '0')} issued salary`,
      })),
    ],
  },
  ...(values.kind === 'LEAVE_ENCASHMENT'
    ? [
        {
          key: 'leaveType',
          label: 'Eligible leave type',
          options: [
            { value: '', label: 'No eligible leave (only policy-supported zero)' },
            ...candidates.leaveTypes.map((type) => ({
              value: type.id,
              label: `${type.name} (${type.code})`,
            })),
          ],
        },
        { key: 'days', label: 'Actual encashment days (whole or half)', type: 'decimal' as const },
      ]
    : []),
  ...(values.kind === 'NOTICE_RECOVERY'
    ? [
        { key: 'waived', label: 'Reviewed waived notice days', type: 'integer' as const },
        { key: 'waiver', label: 'Waiver approval evidence reference', optional: true },
      ]
    : []),
  ...(!['LEAVE_ENCASHMENT', 'NOTICE_RECOVERY'].includes(values.kind)
    ? [
        {
          key: 'gross',
          label: 'Explicit evidenced gross valuation (including resolved zero)',
          type: 'decimal' as const,
        },
      ]
    : []),
  ...(values.kind === 'BONUS'
    ? [
        {
          key: 'sourceKey',
          label: 'Distinct bonus / incentive source',
          options: ['STATUTORY_BONUS', 'PERFORMANCE_BONUS', 'INCENTIVE'].map((value) => ({
            value,
            label: label(value),
          })),
        },
      ]
    : []),
  ...(values.kind.startsWith('OTHER_')
    ? [{ key: 'sourceKey', label: 'Unique business source reference' }]
    : []),
  ...(!['NOTICE_RECOVERY', 'OTHER_RECOVERY'].includes(values.kind)
    ? [
        { key: 'taxable', label: 'Reviewed taxable amount', type: 'decimal' as const },
        { key: 'exempt', label: 'Reviewed exempt amount', type: 'decimal' as const },
        { key: 'withholding', label: 'Reviewed withholding amount', type: 'decimal' as const },
      ]
    : []),
  { key: 'document', label: 'Actual source document reference' },
  {
    key: 'eligibility',
    label: 'Eligibility decision, including service conditions',
    type: 'textarea',
  },
  { key: 'formula', label: 'Approved formula / legal assessment reference' },
  { key: 'assessment', label: 'Tax assessment reference' },
  { key: 'reason', label: 'Valuation reason and zero-value explanation', type: 'textarea' },
];
