import { describe, expect, it } from 'vitest';

import {
  policyForm,
  policyUpdate,
  validateSessionPolicyForm,
  type SessionPolicyForm,
} from './sessionPolicyModel';

const valid: SessionPolicyForm = {
  absoluteHours: '120',
  idleMinutes: '',
  accessMinutes: '60',
  reason: 'Company security review',
};

describe('client session policy form boundaries', () => {
  it('rejects an absolute lifetime above five days', () => {
    expect(validateSessionPolicyForm({ ...valid, absoluteHours: '121' })).not.toBeNull();
  });
  it('requires an audit reason', () => {
    expect(validateSessionPolicyForm({ ...valid, reason: '   ' })).not.toBeNull();
  });
  it('rejects control characters inside an audit reason', () => {
    expect(validateSessionPolicyForm({ ...valid, reason: 'review\nforged event' })).not.toBeNull();
  });
  it('preserves valid whole-second policies when displayed in hours and minutes', () => {
    const form = {
      ...policyForm({
        version: 2,
        absoluteTtlSeconds: 61,
        idleTtlSeconds: 60,
        accessTtlSeconds: 31,
      }),
      reason: 'Retain second precision',
    };
    expect(validateSessionPolicyForm(form)).toBeNull();
    expect(policyUpdate(form, 2, 'request').accessTtlSeconds).toBe(31);
    expect(policyUpdate(form, 2, 'request').absoluteTtlSeconds).toBe(61);
    expect(validateSessionPolicyForm({ ...valid, accessMinutes: '0.525' })).not.toBeNull();
  });
  it('bounds idle duration by absolute duration and keeps access short', () => {
    expect(
      validateSessionPolicyForm({ ...valid, absoluteHours: '1', idleMinutes: '61' })
    ).not.toBeNull();
    expect(validateSessionPolicyForm({ ...valid, accessMinutes: '61' })).not.toBeNull();
    expect(validateSessionPolicyForm(valid)).toBeNull();
  });
});
