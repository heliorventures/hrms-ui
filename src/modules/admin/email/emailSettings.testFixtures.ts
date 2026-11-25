import type { EmailSettings } from './emailSettingsModel';

export const savedEmailSettings: EmailSettings = {
  id: 'settings',
  version: 3,
  enabled: false,
  smtpHost: 'smtp.gmail.com',
  smtpPort: 465,
  tlsMode: 'implicit',
  senderName: 'Fixture Company',
  senderEmail: 'sender@example.invalid',
  accountEmail: 'sender@example.invalid',
  credentialPresent: true,
  categories: { leave: true, approval: true, payslip: true, missedPunchOut: true },
};
