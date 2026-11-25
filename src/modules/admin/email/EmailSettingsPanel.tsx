import { useState } from 'react';

import { authorizationStateKey, createPermissionService } from '../../../auth/permissionService';
import Button from '../../../components/common/Button';
import FeedbackToast from '../../../components/common/FeedbackToast';
import PageInformation from '../../../components/common/PageInformation';
import { useAuth } from '../../../contexts/AuthContext';

import { EmailAccountFields, EmailAlertFields } from './EmailSettingsFields';
import {
  canManageEmail,
  canTestEmail,
  canViewEmail,
  emailDraft,
  emailDraftIsDirty,
  emailTestMessage,
  type EmailSettings,
} from './emailSettingsModel';
import { useEmailSettings } from './useEmailSettings';

type Controller = ReturnType<typeof useEmailSettings>;

const EmailForm = ({ saved, controller }: { saved: EmailSettings; controller: Controller }) => {
  const { clientSession } = useAuth();
  const access = createPermissionService(clientSession);
  const manage = canManageEmail(access);
  const [draft, setDraft] = useState(() => emailDraft(saved));
  const disabled = !manage || controller.busy;
  const dirty = emailDraftIsDirty(draft, saved);
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void controller.save(draft);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-content-secondary">
          Email {saved.enabled ? 'enabled' : 'disabled'} · Password{' '}
          {saved.credentialPresent ? 'saved' : 'not saved'}
        </p>
        <Button variant="outline" disabled={controller.busy} onClick={controller.reload}>
          {dirty ? 'Discard edits and reload' : 'Refresh email settings'}
        </Button>
      </div>
      <EmailAccountFields
        draft={draft}
        setDraft={setDraft}
        disabled={disabled}
        manage={manage}
        busy={controller.busy}
      />
      <EmailAlertFields draft={draft} setDraft={setDraft} disabled={disabled} />
      <div className="flex flex-wrap gap-3">
        {manage && (
          <Button type="submit" busy={controller.busy} busyLabel="Saving email settings…">
            Save email settings
          </Button>
        )}
        {canTestEmail(access) && (
          <Button
            variant="outline"
            disabled={controller.busy}
            onClick={() => void controller.sendTest()}
          >
            Test saved settings
          </Button>
        )}
      </div>
      {canTestEmail(access) && (
        <p className="text-sm text-content-secondary">
          Tests use saved settings and go only to the saved sending-account mailbox.
        </p>
      )}
    </form>
  );
};

const EmailSettingsBody = ({ controller }: { controller: Controller }) => {
  if (controller.loading) return <p role="status">Loading email settings...</p>;
  if (!controller.saved)
    return <Button onClick={controller.reload}>Retry loading email settings</Button>;
  return (
    <EmailForm
      key={`${controller.saved.id}:${controller.saved.version}`}
      saved={controller.saved}
      controller={controller}
    />
  );
};

const AuthorizedEmailSettings = () => {
  const controller = useEmailSettings();
  return (
    <div className="space-y-4">
      {controller.error && <FeedbackToast variant="error">{controller.error}</FeedbackToast>}
      {controller.savedNotice && <p role="status">Email settings saved.</p>}
      <EmailSettingsBody controller={controller} />
      {controller.test && (
        <div className="space-y-2">
          <p role="status">{emailTestMessage(controller.test)}</p>
          <Button
            variant="outline"
            disabled={controller.busy}
            onClick={() => void controller.checkTest()}
          >
            Check test status
          </Button>
        </div>
      )}
      <PageInformation title="Company email setup">
        <p>
          Use your company SMTP server and its sending-account credential. For Google, use an App
          Password with 2-Step Verification, when available for your account.
        </p>
        <p>
          Port 465 uses TLS; port 587 upgrades with STARTTLS before signing in. Changing the server,
          port or account requires replacing or removing the password.
        </p>
        <p>
          Saved passwords are encrypted and never returned to this screen. Removing one disables
          email. Enabling email applies to new important events; earlier events are not replayed.
        </p>
        <p>
          Server acceptance does not guarantee inbox delivery. Missing email addresses do not affect
          the existing in-app notification channel.
        </p>
      </PageInformation>
    </div>
  );
};

const EmailSettingsPanel = () => {
  const { tenantId, user, clientSession } = useAuth();
  if (!canViewEmail(createPermissionService(clientSession)))
    return <p>Email settings access is required.</p>;
  return (
    <AuthorizedEmailSettings
      key={JSON.stringify([tenantId, user?.id, authorizationStateKey(clientSession)])}
    />
  );
};

export default EmailSettingsPanel;
