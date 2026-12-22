import { describe, expect, it } from 'vitest';

import { compOffPolicyInput, emptyCompOffPolicy } from './compOffPolicyForm';

describe('comp-off earning approval policy', () => {
  it('defaults new policy earning to HR approval, independently of utilization', () => {
    expect(compOffPolicyInput(emptyCompOffPolicy)).toHaveProperty(
      'earningApprovalMode',
      'DISCOVER_THEN_HR_APPROVE'
    );
  });
});
