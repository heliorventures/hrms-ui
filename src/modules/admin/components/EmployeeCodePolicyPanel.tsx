import { useCallback, useEffect, useState } from 'react';

import {
  ConfigureEmployeeCodePolicyDocument,
  EmployeeCodePolicyDocument,
  type EmployeeCodePolicyQuery,
} from '../../../api/rbac/graphql';
import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import Input from '../../../components/common/Input';
import { useAuth } from '../../../contexts/AuthContext';
import { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

const EmployeeCodePolicyEditor = () => {
  const client = useGraphClient('client');
  const [policy, setPolicy] = useState<EmployeeCodePolicyQuery['employeeCodePolicy'] | null>(null);
  const [prefix, setPrefix] = useState('');
  const [padding, setPadding] = useState('4');
  const [highWater, setHighWater] = useState('0');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      const data = (await client.request(EmployeeCodePolicyDocument)).employeeCodePolicy;
      setPolicy(data);
      setPrefix(data.prefix);
      setPadding(String(data.padding));
      setHighWater(data.highWater);
    } catch (cause) {
      setError(graphQlUserMessage(cause));
    }
  }, [client]);
  useEffect(() => {
    void load();
  }, [load]);
  const save = async () => {
    if (!policy || busy || !reason.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const result = await client.request(ConfigureEmployeeCodePolicyDocument, {
        input: {
          prefix: prefix.trim(),
          padding: Number(padding),
          startingHighWater: highWater.trim(),
          expectedRevision: policy.revision,
          reason: reason.trim(),
        },
      });
      setPolicy(result.configureEmployeeCodePolicy);
      setReason('');
    } catch (cause) {
      setError(graphQlUserMessage(cause));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <details>
        <summary className="cursor-pointer font-semibold">Employee code allocation</summary>
        <p className="my-2 text-sm text-content-muted">
          Codes remain fixed. Joining dates never change the next allocation. Review mixed
          historical formats before choosing a starting value.
        </p>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          {error && <p role="alert">{error}</p>}
          {policy?.reviewRequired && (
            <p role="status">
              Historical codes need a reviewed format and starting high-water value before automatic
              creation.
            </p>
          )}
          <Input
            label="Code prefix"
            value={prefix}
            onChange={(event) => setPrefix(event.target.value)}
            required
            maxLength={24}
          />
          <Input
            label="Code digits"
            type="number"
            min={1}
            max={18}
            value={padding}
            onChange={(event) => setPadding(event.target.value)}
            required
          />
          <Input
            label="Starting high-water value"
            value={highWater}
            onChange={(event) => setHighWater(event.target.value)}
            inputMode="numeric"
            required
          />
          <Input
            label="Code policy change reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            required
            maxLength={1000}
            fullWidth
          />
          <p className="text-sm">
            Next preview: {policy?.preview ?? 'Review required or sequence exhausted'}. Preview does
            not reserve a code.
          </p>
          <Button type="submit" disabled={!policy || busy}>
            Save code policy
          </Button>
        </form>
      </details>
    </Card>
  );
};
const EmployeeCodePolicyPanel = () => {
  const { can } = useAuth();
  return can('employee:code_configure') ? <EmployeeCodePolicyEditor /> : null;
};
export default EmployeeCodePolicyPanel;
