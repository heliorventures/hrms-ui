import type { GraphQLClient } from 'graphql-request';

import { DecideFnfValuationDocument } from '../../../api/graphql/graphql';
import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';

import { amount, label } from './fnfModel';
import type { useFnfCase } from './useFnfCase';
import type { FnfPermissions } from './useFnfPermissions';

export const FnfSourceSelection = ({
  state,
  permissions,
  client,
  separationId,
}: {
  state: ReturnType<typeof useFnfCase>;
  permissions: FnfPermissions;
  client: GraphQLClient;
  separationId: string;
}) => {
  if (!state.data) return null;
  const toggle = (id: string) => {
    state.setSelected((selected) =>
      selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]
    );
    state.setDirty(true);
  };
  const { reason } = state.values;
  return (
    <div className="space-y-3">
      <p>
        Select independently approved benefits and actual outstanding sources. Include evidenced
        zero Leave, gratuity, bonus and notice decisions.
      </p>
      {state.data.candidates.valuations.map(({ valuation, approval }) => (
        <div key={valuation.id} className="rounded border p-3">
          <label>
            <input
              type="checkbox"
              disabled={!permissions.prepare || approval?.decision !== 'APPROVED'}
              checked={state.selected.includes(valuation.id)}
              onChange={() => toggle(valuation.id)}
            />{' '}
            {label(valuation.kind)} · {label(valuation.basis.source_key)} ·{' '}
            {amount(valuation.gross_minor)} gross · {amount(valuation.withholding_minor)} withheld ·{' '}
            {approval?.decision ?? 'Awaiting independent review'}
          </label>
          {permissions.approve && !approval && valuation.created_by !== permissions.userId && (
            <div className="flex gap-2">
              {[true, false].map((approve) => (
                <Button
                  key={String(approve)}
                  disabled={state.busy || reason.trim().length < 5}
                  onClick={() =>
                    void state.run(() =>
                      client.request(DecideFnfValuationDocument, {
                        separationId,
                        valuationId: valuation.id,
                        sourceVersion: valuation.source_version,
                        approve,
                        reason,
                        evidence: { assessment_reference: reason },
                      })
                    )
                  }
                >
                  {approve ? 'Approve valuation' : 'Reject valuation'}
                </Button>
              ))}
            </div>
          )}
        </div>
      ))}
      {state.data.candidates.liabilities.map((source) => (
        <div key={source.id} className="rounded border p-3">
          <label>
            <input
              type="checkbox"
              disabled={!permissions.prepare || source.available_minor !== source.outstanding_minor}
              checked={state.selected.includes(source.id)}
              onChange={() => toggle(source.id)}
            />{' '}
            {label(source.source_kind)} · outstanding {amount(source.outstanding_minor)} · available{' '}
            {amount(source.available_minor)}
          </label>
          {source.source_kind === 'EXPENSE_ACTUAL' && state.selected.includes(source.id) && (
            <div className="grid gap-2 sm:grid-cols-2">
              {(['amount', 'reference'] as const).map((field) => (
                <Input
                  key={field}
                  label={
                    field === 'amount'
                      ? 'Reviewed claim withholding (enter explicit zero if resolved)'
                      : 'Tax assessment evidence reference'
                  }
                  value={state.claims[source.id]?.[field] ?? ''}
                  disabled={!permissions.prepare}
                  onChange={(event) => {
                    const { value } = event.target;
                    state.setClaims((current) => ({
                      ...current,
                      [source.id]: {
                        amount: '',
                        reference: '',
                        ...current[source.id],
                        [field]: value,
                      },
                    }));
                    state.setDirty(true);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
