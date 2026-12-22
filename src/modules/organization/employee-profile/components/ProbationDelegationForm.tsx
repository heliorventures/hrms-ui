import type { GraphQLClient } from 'graphql-request';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';

import DELEGATE from '../../../../api/documents/delegateProbationHod.graphql?raw';
import OPTIONS from '../../../../api/documents/probationDelegateOptions.graphql?raw';
import { useAsyncScope } from '../../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../../utils/graphqlUserMessage';

type Option = { userId: string; name: string; scope: string };
type Case = { id: string; revision: number; workflowStepId: string | null };
export const ProbationDelegationForm = ({
  client,
  item,
  onSaved,
}: {
  client: GraphQLClient;
  item: Case;
  onSaved: () => Promise<void>;
}) => {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Option[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [validFrom, setValidFrom] = useState('');
  const [validThrough, setValidThrough] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const owner = useMemo(
    () => ({ client, id: item.id, revision: item.revision }),
    [client, item.id, item.revision]
  );
  const scope = useAsyncScope(owner);
  const selected = options.find((option) => `${option.userId}:${option.scope}` === selectedId);
  useLayoutEffect(() => {
    setOptions([]);
    setSelectedId('');
    setValidFrom('');
    setValidThrough('');
    setReason('');
    setError('');
    setSaving(false);
  }, [scope]);
  useEffect(() => {
    if (!open) return;
    const isCurrent = scope.capture();
    void client
      .request<{ probationDelegateOptions: Option[] }>(OPTIONS, { caseId: item.id })
      .then((r) => {
        if (isCurrent()) setOptions(r.probationDelegateOptions);
      })
      .catch((e: unknown) => {
        if (isCurrent()) setError(graphQlUserMessage(e));
      });
  }, [client, item.id, open, scope]);
  const save = async () => {
    if (!selected || !item.workflowStepId) return;
    const request = scope.begin();
    if (!request) return;
    setSaving(true);
    setError('');
    try {
      await client.request(DELEGATE, {
        input: {
          caseId: item.id,
          expectedRevision: item.revision,
          workflowStepId: item.workflowStepId,
          delegateUserId: selected.userId,
          delegateScope: selected.scope,
          validFrom,
          validThrough,
          reason: reason.trim(),
        },
      });
      if (request.isCurrent()) await onSaved();
    } catch (e: unknown) {
      if (request.isCurrent()) setError(graphQlUserMessage(e));
    } finally {
      if (request.isCurrent()) setSaving(false);
      request.release();
    }
  };
  return (
    <details>
      <summary onClick={() => setOpen(true)}>Delegate this assessment</summary>
      {error ? <p role="alert">{error}</p> : null}
      <label>
        Delegate reviewer{' '}
        <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
          <option value="">Select an eligible reviewer</option>
          {options.map((option) => (
            <option
              key={`${option.userId}:${option.scope}`}
              value={`${option.userId}:${option.scope}`}
            >
              {option.name} ({option.scope})
            </option>
          ))}
        </select>
      </label>
      <label>
        Valid from{' '}
        <input type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} />
      </label>
      <label>
        Valid through{' '}
        <input type="date" value={validThrough} onChange={(e) => setValidThrough(e.target.value)} />
      </label>
      <label>
        Delegation reason <input value={reason} onChange={(e) => setReason(e.target.value)} />
      </label>
      <button
        type="button"
        disabled={saving || !selected || !validFrom || !validThrough || !reason.trim()}
        onClick={() => void save()}
      >
        Delegate assessment
      </button>
    </details>
  );
};
