import { useState } from 'react';

import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';

import type { BankApi } from './bankApi';
import { type BankTemplate, templateDefinition } from './bankModel';
import { BankTemplateColumns } from './BankTemplateColumns';
import { useBankCommand } from './useBankCommand';

export const BankTemplateEditor = ({
  api,
  template,
  onSaved,
}: {
  api: BankApi;
  template: BankTemplate | null;
  onSaved: (message: string) => void;
}) => {
  const [name, setName] = useState(template?.name ?? 'Salary payments');
  const [enabled, setEnabled] = useState(template?.enabled ?? true);
  const [definition, setDefinition] = useState(template?.definition ?? templateDefinition());
  const [reason, setReason] = useState('');
  const command = useBankCommand();
  const save = () => {
    const input = {
      templateId: template?.id ?? null,
      expectedRevision: template?.revision ?? 0,
      name,
      enabled,
      definition,
      reason,
    };
    void command.run(
      input,
      (requestId) => api.saveTemplate({ ...input, requestId }),
      (result) => {
        onSaved(
          `Template revision ${result.acceptedRevision} saved. Current revision: ${result.template.revision}.`
        );
      }
    );
  };
  return (
    <Card
      title={
        template ? `Edit ${template.name} · revision ${template.revision}` : 'New bank CSV template'
      }
    >
      <div className="space-y-3">
        <fieldset disabled={command.busy} className="flex flex-wrap gap-4">
          <label>
            Template name{' '}
            <input value={name} maxLength={120} onChange={(event) => setName(event.target.value)} />
          </label>
          <label>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(event) => setEnabled(event.target.checked)}
            />{' '}
            Available for new batches
          </label>
          <label>
            Separator{' '}
            <select
              value={definition.delimiter}
              onChange={(event) => setDefinition({ ...definition, delimiter: event.target.value })}
            >
              <option value=",">Comma</option>
              <option value=";">Semicolon</option>
              <option value={'\t'}>Tab</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={definition.header}
              onChange={(event) => setDefinition({ ...definition, header: event.target.checked })}
            />{' '}
            Include headings
          </label>
          <label>
            <input
              type="checkbox"
              checked={definition.bom}
              onChange={(event) => setDefinition({ ...definition, bom: event.target.checked })}
            />{' '}
            Include UTF-8 signature
          </label>
          <label>
            Debit account (if required){' '}
            <input
              autoComplete="off"
              inputMode="numeric"
              value={definition.debitAccount}
              maxLength={34}
              onChange={(event) =>
                setDefinition({ ...definition, debitAccount: event.target.value })
              }
            />
          </label>
        </fieldset>
        <BankTemplateColumns
          value={definition.columns}
          onChange={(columns) => setDefinition({ ...definition, columns })}
          disabled={command.busy}
        />
        <label className="block">
          Change reason{' '}
          <input
            className="w-full"
            value={reason}
            maxLength={500}
            disabled={command.busy}
            onChange={(event) => setReason(event.target.value)}
          />
        </label>
        {command.error && <p role="alert">{command.error}</p>}
        <Button
          busy={command.busy}
          disabled={!name.trim() || reason.trim().length < 5}
          onClick={save}
        >
          Save template version
        </Button>
      </div>
    </Card>
  );
};
