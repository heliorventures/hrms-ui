import { useCallback, useState } from 'react';

import type { BankApi } from './bankApi';
import { type BatchDetail, type SelectedCandidates, prepareSelections } from './bankModel';
import { useBankCommand } from './useBankCommand';
import { useBankQuery } from './useBankQuery';

export const useBankPreparation = (
  api: BankApi,
  month: number,
  year: number,
  onPrepared: (batch: BatchDetail) => void
) => {
  const [after, setAfter] = useState<string | null>(null);
  const [selected, setSelection] = useState<SelectedCandidates>({});
  const [templateId, setTemplate] = useState('');
  const [date, setValueDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const [checked, setChecked] = useState(false);
  const load = useCallback(() => api.candidates(month, year, after), [api, month, year, after]);
  const loadTemplates = useCallback(() => api.availableTemplates(), [api]);
  const result = useBankQuery(load);
  const templates = useBankQuery(loadTemplates);
  const command = useBankCommand();
  const template = templates.data?.find((item) => item.id === templateId && item.enabled);
  const setSelected = (value: SelectedCandidates) => {
    setSelection(value);
    setChecked(false);
  };
  const setTemplateId = (value: string) => {
    setTemplate(value);
    setChecked(false);
  };
  const setDate = (value: string) => {
    setValueDate(value);
    setChecked(false);
  };
  const prepare = () => {
    if (!checked || !template) return;
    const input = {
      month,
      year,
      templateId,
      templateRevision: template.revision,
      valueDate: date,
      reason,
      selected,
    };
    void command.run(
      input,
      (requestId) =>
        api.prepare({
          requestId,
          month,
          year,
          templateId,
          templateRevision: template.revision,
          valueDate: date,
          reason,
          selections: prepareSelections(selected),
        }),
      (batch) => {
        setSelected({});
        onPrepared(batch);
      }
    );
  };
  const canPrepare = Boolean(
    template && date && checked && reason.trim().length >= 5 && Object.keys(selected).length
  );
  return {
    after,
    setAfter,
    selected,
    setSelected,
    templateId,
    setTemplateId,
    date,
    setDate,
    reason,
    setReason,
    checked,
    setChecked,
    result,
    templates,
    command,
    prepare,
    canPrepare,
  };
};
