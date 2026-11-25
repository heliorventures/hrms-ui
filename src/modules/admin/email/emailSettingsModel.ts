import type {
  CompanyEmailSettingsQuery,
  EmailCredentialAction,
  SaveEmailSettingsInput,
  SendCompanyEmailSettingsTestMutation,
} from '../../../api/notification/graphql';
import { PERMISSIONS } from '../../../auth/permissions';
import type { PermissionService } from '../../../auth/permissionService';

export type EmailSettings = CompanyEmailSettingsQuery['emailSettings'];
export type EmailTestStatus = SendCompanyEmailSettingsTestMutation['sendEmailSettingsTest'];
export type EmailSettingsDraft = Omit<
  SaveEmailSettingsInput,
  'expectedVersion' | 'credentialValue'
> & { credentialValue: string };
const all = ['ALL'] as const;
export const canViewEmail = (permissions: PermissionService) =>
  permissions.canScopedPermission(PERMISSIONS.emailSettingsRead, all);
export const canManageEmail = (permissions: PermissionService) =>
  canViewEmail(permissions) &&
  permissions.canScopedPermission(PERMISSIONS.emailSettingsManage, all);
export const canTestEmail = (permissions: PermissionService) =>
  canViewEmail(permissions) && permissions.canScopedPermission(PERMISSIONS.emailSettingsTest, all);
export const EMAIL_CATEGORIES = [
  { key: 'leave', label: 'Leave requests and decisions' },
  { key: 'approval', label: 'Important approvals and decisions' },
  { key: 'payslip', label: 'New payslips' },
  { key: 'missedPunchOut', label: 'Missed punch-out reminders' },
] as const;
export function emailDraft(saved: EmailSettings): EmailSettingsDraft {
  return {
    enabled: saved.enabled,
    smtpHost: saved.smtpHost,
    smtpPort: saved.smtpPort,
    senderName: saved.senderName,
    senderEmail: saved.senderEmail,
    accountEmail: saved.accountEmail,
    categories: {
      leave: saved.categories.leave,
      approval: saved.categories.approval,
      payslip: saved.categories.payslip,
      missedPunchOut: saved.categories.missedPunchOut,
    },
    credentialAction: 'PRESERVE',
    credentialValue: '',
  };
}
export function emailSaveInput(
  draft: EmailSettingsDraft,
  saved: EmailSettings
): SaveEmailSettingsInput {
  if (draft.credentialAction === 'REPLACE' && !draft.credentialValue.trim())
    throw new Error('Enter a sending-account password before saving its replacement.');
  if (draft.enabled && !saved.credentialPresent && draft.credentialAction === 'PRESERVE')
    throw new Error('Add a sending-account password before enabling email.');
  return {
    expectedVersion: saved.version,
    enabled: draft.credentialAction === 'CLEAR' ? false : draft.enabled,
    smtpHost: draft.smtpHost,
    smtpPort: draft.smtpPort,
    senderName: draft.senderName,
    senderEmail: draft.senderEmail,
    accountEmail: draft.accountEmail,
    categories: {
      leave: draft.categories.leave,
      approval: draft.categories.approval,
      payslip: draft.categories.payslip,
      missedPunchOut: draft.categories.missedPunchOut,
    },
    credentialAction: draft.credentialAction,
    credentialValue: draft.credentialAction === 'REPLACE' ? draft.credentialValue : undefined,
  };
}
export function credentialActionDraft(
  draft: EmailSettingsDraft,
  action: EmailCredentialAction
): EmailSettingsDraft {
  return {
    ...draft,
    credentialAction: action,
    credentialValue: '',
    enabled: action === 'CLEAR' ? false : draft.enabled,
  };
}
export function emailDraftIsDirty(draft: EmailSettingsDraft, saved: EmailSettings): boolean {
  if (draft.credentialAction !== 'PRESERVE' || draft.credentialValue !== '') return true;
  return (
    (
      ['enabled', 'smtpHost', 'smtpPort', 'senderName', 'senderEmail', 'accountEmail'] as const
    ).some((key) => draft[key] !== saved[key]) ||
    EMAIL_CATEGORIES.some(({ key }) => draft.categories[key] !== saved.categories[key])
  );
}
export function emailTestMessage(test: EmailTestStatus): string {
  switch (test.state) {
    case 'QUEUED':
      return 'Test queued for the saved sending-account mailbox.';
    case 'ACCEPTED':
      return 'Your email server accepted the test. Check the saved sending-account mailbox.';
    case 'UNCERTAIN':
      return 'The server response was uncertain. This test will not be sent again automatically.';
    case 'SKIPPED':
      return 'The test was not sent because settings or access changed. Review the saved settings.';
    default:
      return 'The test was not accepted. Review the saved server and sending-account settings.';
  }
}
