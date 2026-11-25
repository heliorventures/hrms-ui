import { useEffect, useRef, useState } from 'react';

import {
  CompanyEmailSettingsDocument,
  CompanyEmailSettingsTestDocument,
  SaveCompanyEmailSettingsDocument,
  SendCompanyEmailSettingsTestDocument,
} from '../../../api/notification/graphql';
import { createPermissionService } from '../../../auth/permissionService';
import { useAuth } from '../../../contexts/AuthContext';
import { useCompanyMutation } from '../useCompanyMutation';
import { useCompanyResource } from '../useCompanyResource';

import {
  canManageEmail,
  canTestEmail,
  emailSaveInput,
  type EmailSettings,
  type EmailSettingsDraft,
  type EmailTestStatus,
} from './emailSettingsModel';

/** Only mounted inside the current, read-authorized Settings section. */
export function useEmailSettings() {
  const { clientSession } = useAuth();
  const access = createPermissionService(clientSession);
  const latest = useRef(access);
  latest.current = access;
  const resource = useCompanyResource(CompanyEmailSettingsDocument, {});
  const mutation = useCompanyMutation();
  const [updated, setUpdated] = useState<EmailSettings>();
  const [test, setTest] = useState<EmailTestStatus>();
  const [savedNotice, setSavedNotice] = useState(false);
  const testStarted = useRef(0);
  const saved = updated ?? resource.data?.emailSettings;

  async function save(draft: EmailSettingsDraft) {
    if (!saved || !canManageEmail(latest.current)) return;
    let input;
    try {
      input = emailSaveInput(draft, saved);
    } catch (failure) {
      // These are fixed local validation messages, never provider responses.
      mutation.setError(failure instanceof Error ? failure.message : 'Review the email settings.');
      return;
    }
    const result = await mutation.run(SaveCompanyEmailSettingsDocument, { input });
    if (result) {
      setUpdated(result.saveEmailSettings);
      setSavedNotice(true);
      setTest(undefined);
    }
  }
  async function sendTest() {
    if (!saved || !canTestEmail(latest.current)) return;
    const result = await mutation.run(SendCompanyEmailSettingsTestDocument, {
      expectedVersion: saved.version,
    });
    if (result) {
      testStarted.current = Date.now();
      setTest(result.sendEmailSettingsTest);
    }
  }
  async function checkTest() {
    if (!test || !canTestEmail(latest.current)) return;
    const result = await mutation.run(CompanyEmailSettingsTestDocument, { id: test.id });
    if (result) setTest(result.emailSettingsTest);
  }
  useEffect(() => {
    if (
      test?.state !== 'QUEUED' ||
      mutation.busy ||
      !canTestEmail(access) ||
      Date.now() - testStarted.current >= 30_000
    )
      return;
    const timer = window.setTimeout(() => {
      void checkTest();
    }, 2_000);
    return () => window.clearTimeout(timer);
    // Current test and mutation ownership are rechecked before every status read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [test, mutation.busy, clientSession]);
  function reload() {
    if (mutation.busy) return;
    setUpdated(undefined);
    setTest(undefined);
    setSavedNotice(false);
    resource.reload();
  }
  return {
    saved,
    test,
    savedNotice,
    loading: resource.loading,
    error: mutation.error ?? resource.error,
    busy: mutation.busy,
    save,
    sendTest,
    checkTest,
    reload,
  };
}
