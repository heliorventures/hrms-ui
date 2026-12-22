import type { useBankPreparation } from './useBankPreparation';

export const BankPreparationOptions = ({
  state,
}: {
  state: ReturnType<typeof useBankPreparation>;
}) => (
  <fieldset disabled={state.command.busy} className="flex flex-wrap gap-4">
    <label>
      CSV template{' '}
      <select
        value={state.templateId}
        onChange={(event) => state.setTemplateId(event.target.value)}
      >
        <option value="">Choose template</option>
        {state.templates.data
          ?.filter((item) => item.enabled)
          .map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} · version {item.revision}
            </option>
          ))}
      </select>
    </label>
    <label>
      Payment value date{' '}
      <input
        type="date"
        value={state.date}
        onChange={(event) => state.setDate(event.target.value)}
      />
    </label>
    <label>
      Preparation reason{' '}
      <input
        value={state.reason}
        maxLength={500}
        onChange={(event) => state.setReason(event.target.value)}
      />
    </label>
    <label>
      <input
        type="checkbox"
        checked={state.checked}
        onChange={(event) => state.setChecked(event.target.checked)}
      />{' '}
      I checked the selected amounts, beneficiary names and bank accounts.
    </label>
  </fieldset>
);
