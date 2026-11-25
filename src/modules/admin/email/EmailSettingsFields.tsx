import type { Dispatch, SetStateAction } from 'react';

import type { EmailCredentialAction } from '../../../api/notification/graphql';
import Card from '../../../components/common/Card';
import Input from '../../../components/common/Input';
import Select from '../../../components/common/Select';

import {
  credentialActionDraft,
  EMAIL_CATEGORIES,
  type EmailSettingsDraft,
} from './emailSettingsModel';

type FieldsProps = {
  draft: EmailSettingsDraft;
  setDraft: Dispatch<SetStateAction<EmailSettingsDraft>>;
  disabled: boolean;
  manage: boolean;
  busy: boolean;
};
export const EmailAccountFields = ({ draft, setDraft, disabled, manage, busy }: FieldsProps) => {
  const textField = (
    key: 'smtpHost' | 'senderName' | 'senderEmail' | 'accountEmail',
    label: string,
    type = 'text'
  ) => (
    <Input
      fullWidth
      label={label}
      type={type}
      value={draft[key]}
      disabled={disabled}
      maxLength={key === 'senderName' ? 120 : 254}
      onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))}
    />
  );
  return (
    <Card title="Sending account">
      <div className="grid gap-4 md:grid-cols-2">
        {textField('smtpHost', 'SMTP server')}
        <Select
          fullWidth
          label="Secure connection"
          value={String(draft.smtpPort)}
          disabled={disabled}
          options={[
            { value: '465', label: '465 — TLS' },
            { value: '587', label: '587 — STARTTLS' },
          ]}
          onChange={(event) =>
            setDraft((current) => ({ ...current, smtpPort: Number(event.target.value) }))
          }
        />
        {textField('accountEmail', 'Sending-account email', 'email')}
        {textField('senderEmail', 'Sender email', 'email')}
        {textField('senderName', 'Sender name')}
        {manage && (
          <Select
            fullWidth
            label="Password action"
            disabled={busy}
            value={draft.credentialAction}
            options={[
              { value: 'PRESERVE', label: 'Keep saved password' },
              { value: 'REPLACE', label: 'Replace password' },
              { value: 'CLEAR', label: 'Remove password and disable email' },
            ]}
            onChange={(event) =>
              setDraft((current) =>
                credentialActionDraft(current, event.target.value as EmailCredentialAction)
              )
            }
          />
        )}
        {manage && draft.credentialAction === 'REPLACE' && (
          <Input
            fullWidth
            label="Sending-account password"
            type="password"
            autoComplete="new-password"
            value={draft.credentialValue}
            disabled={busy}
            maxLength={1024}
            onChange={(event) =>
              setDraft((current) => ({ ...current, credentialValue: event.target.value }))
            }
          />
        )}
      </div>
    </Card>
  );
};

export const EmailAlertFields = ({
  draft,
  setDraft,
  disabled,
}: Pick<FieldsProps, 'draft' | 'setDraft' | 'disabled'>) => (
  <Card title="Important alerts">
    <div className="space-y-3">
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={draft.enabled}
          disabled={disabled || draft.credentialAction === 'CLEAR'}
          onChange={(event) =>
            setDraft((current) => ({ ...current, enabled: event.target.checked }))
          }
        />
        Enable important-alert emails
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        {EMAIL_CATEGORIES.map(({ key, label }) => (
          <label key={key} className="flex items-center gap-2">
            <input
              type="checkbox"
              disabled={disabled}
              checked={draft.categories[key]}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  categories: { ...current.categories, [key]: event.target.checked },
                }))
              }
            />
            {label}
          </label>
        ))}
      </div>
      <p className="text-sm text-content-secondary">
        Existing in-app notifications stay available.
      </p>
    </div>
  </Card>
);
