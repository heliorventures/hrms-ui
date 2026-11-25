import { describe, expect, it } from 'vitest';

import type { ParsedClientSession } from '../../../auth/clientSession';
import { createPermissionService } from '../../../auth/permissionService';

import {
  canManageEmail,
  canTestEmail,
  canViewEmail,
  emailDraft,
  emailSaveInput,
} from './emailSettingsModel';

const service = (codes: string[], scope = 'ALL') =>
  createPermissionService({
    permissions: new Set(codes),
    permissionScopes: Object.fromEntries(codes.map((code) => [code, scope])),
    resourceScopes: {},
    jwtRoles: ['A_CUSTOM_ROLE'],
    persona: 'EMPLOYEE',
    mustChangePassword: false,
  } satisfies ParsedClientSession);
const saved = {
  id: 'settings',
  version: 3,
  enabled: false,
  smtpHost: 'smtp.gmail.com',
  smtpPort: 465,
  tlsMode: 'implicit',
  senderName: 'Company',
  senderEmail: 'sender@example.invalid',
  accountEmail: 'sender@example.invalid',
  credentialPresent: true,
  categories: { leave: true, approval: true, payslip: true, missedPunchOut: true },
};
describe('exact email permissions', () => {
  it('read_only_cannot_edit_or_test', () => {
    const read = service(['email_settings:read']);
    expect(canViewEmail(read)).toBe(true);
    expect(canManageEmail(read)).toBe(false);
    expect(canTestEmail(read)).toBe(false);
  });
  it('manage_is_not_test and test_is_not_manage', () => {
    const manage = service(['email_settings:read', 'email_settings:manage']);
    expect(canManageEmail(manage)).toBe(true);
    expect(canTestEmail(manage)).toBe(false);
    const test = service(['email_settings:read', 'email_settings:test']);
    expect(canTestEmail(test)).toBe(true);
    expect(canManageEmail(test)).toBe(false);
    expect(canManageEmail(service(['email_settings:manage']))).toBe(false);
    expect(canTestEmail(service(['email_settings:test']))).toBe(false);
  });
  it('all_scope_required and role labels grant nothing', () => {
    for (const scope of ['SELF', 'TEAM', 'DEPARTMENT', ''])
      expect(canViewEmail(service(['email_settings:read'], scope))).toBe(false);
    expect(canViewEmail(service([]))).toBe(false);
  });
});
describe('write-only credential actions', () => {
  it('blank_password_preserves', () => {
    const input = emailSaveInput(emailDraft(saved), saved);
    expect(input.credentialAction).toBe('PRESERVE');
    expect(input.credentialValue).toBeUndefined();
    expect(input.expectedVersion).toBe(3);
  });
  it('clear_is_explicit and disables email', () => {
    const draft = { ...emailDraft(saved), enabled: true, credentialAction: 'CLEAR' as const };
    const input = emailSaveInput(draft, saved);
    expect(input.enabled).toBe(false);
    expect(input.credentialValue).toBeUndefined();
    expect(emailSaveInput({ ...draft, credentialAction: 'PRESERVE' }, saved).credentialAction).toBe(
      'PRESERVE'
    );
  });
  it('replacement requires an explicit nonblank password', () => {
    expect(() =>
      emailSaveInput(
        { ...emailDraft(saved), credentialAction: 'REPLACE', credentialValue: '' },
        saved
      )
    ).toThrow();
    const input = emailSaveInput(
      { ...emailDraft(saved), credentialAction: 'REPLACE', credentialValue: 'synthetic-only' },
      saved
    );
    expect(input.credentialValue).toBe('synthetic-only');
  });
});
