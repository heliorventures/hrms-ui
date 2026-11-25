/** Fixed safe messages; provider/database response text must never reach this channel. */
export const EMAIL_SETTINGS_MESSAGES: Readonly<Record<string, string | undefined>> = {
  EMAIL_SETTINGS_VERSION_CONFLICT:
    'Email settings changed. Your edits are kept; discard and reload before saving again.',
  EMAIL_SETTINGS_INVALID:
    'Review the email server, sending account and secure connection settings.',
  EMAIL_TRANSPORT_REQUIRES_CREDENTIAL_CHANGE:
    'Replace or remove the password when changing the server, port or sending account.',
  EMAIL_TEST_RATE_LIMITED: 'The email test limit was reached. Wait before requesting another test.',
  EMAIL_SETTINGS_UNAVAILABLE:
    'Email setup is temporarily unavailable. Your edits are kept; try again later.',
  EMAIL_KEY_UNAVAILABLE:
    'Email setup is temporarily unavailable. Your edits are kept; try again later.',
  EMAIL_CREDENTIAL_UNAVAILABLE:
    'Email setup is temporarily unavailable. Your edits are kept; try again later.',
};
