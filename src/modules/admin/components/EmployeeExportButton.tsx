import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { EmployeeCoreDataCsvDocument } from '../../../api/employee-export/graphql';
import { PERMISSIONS } from '../../../auth/permissions';
import { createPermissionService } from '../../../auth/permissionService';
import Button from '../../../components/common/Button';
import FeedbackToast from '../../../components/common/FeedbackToast';
import { useAuth } from '../../../contexts/AuthContext';
import { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import { downloadReportCsv } from '../../reports/downloadReportCsv';

const EmployeeExportButton = () => {
  const client = useGraphClient('client');
  const { clientSession } = useAuth();
  const canExport = createPermissionService(clientSession).canScopedPermission(
    PERMISSIONS.employeeRead,
    ['ALL']
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const alive = useRef(true);
  const request = useRef<object | null>(null);
  const current = useRef({ client, clientSession });
  current.current = { client, clientSession };

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useLayoutEffect(() => {
    request.current = null;
    setBusy(false);
    setError(null);
    setCount(null);
  }, [client, clientSession]);

  const download = async () => {
    if (!canExport || request.current) return;
    const token = {};
    request.current = token;
    setBusy(true);
    setError(null);
    setCount(null);
    const owns = () =>
      alive.current &&
      request.current === token &&
      current.current.client === client &&
      current.current.clientSession === clientSession;
    try {
      const result = await client.request(EmployeeCoreDataCsvDocument);
      if (!owns()) return;
      downloadReportCsv(result.employeeCoreDataCsv.fileName, result.employeeCoreDataCsv.csv);
      setCount(result.employeeCoreDataCsv.rowCount);
    } catch (cause) {
      if (owns()) setError(graphQlUserMessage(cause));
    } finally {
      if (owns()) {
        request.current = null;
        setBusy(false);
      }
    }
  };

  if (!canExport) return null;
  return (
    <div className="space-y-2">
      <Button variant="outline" disabled={busy} onClick={() => void download()}>
        {busy ? 'Preparing employee data…' : 'Download employee data'}
      </Button>
      {error ? (
        <FeedbackToast variant="error" messageKey={error}>
          {error}
        </FeedbackToast>
      ) : null}
      {count !== null ? (
        <p role="status" className="text-sm text-content-secondary">
          Downloaded {count} employees.
        </p>
      ) : null}
    </div>
  );
};

export default EmployeeExportButton;
