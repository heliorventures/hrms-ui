import Button from '../../../components/common/Button';

import { BANK_FIELDS, type FileDefinition } from './bankModel';

export const BankTemplateColumns = ({
  value,
  onChange,
  disabled,
}: {
  value: FileDefinition['columns'];
  onChange: (columns: FileDefinition['columns']) => void;
  disabled: boolean;
}) => {
  const move = (position: number, direction: number) => {
    const columns = [...value];
    const [item] = columns.splice(position, 1);
    columns.splice(position + direction, 0, item);
    onChange(columns);
  };
  const unused = BANK_FIELDS.filter(([field]) => !value.some((column) => column.field === field));
  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend>CSV columns in file order</legend>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              <th scope="col">Field</th>
              <th scope="col">Column heading</th>
              <th scope="col">Order</th>
            </tr>
          </thead>
          <tbody>
            {value.map((column, position) => (
              <tr key={column.field}>
                <td>
                  {BANK_FIELDS.find(([field]) => field === column.field)?.[1] ?? column.field}
                </td>
                <td>
                  <input
                    aria-label={`Heading for ${column.field}`}
                    value={column.heading}
                    maxLength={120}
                    onChange={(event) =>
                      onChange(
                        value.map((item) =>
                          item.field === column.field
                            ? { ...item, heading: event.target.value }
                            : item
                        )
                      )
                    }
                  />
                </td>
                <td className="flex flex-wrap gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Move ${column.field} up`}
                    disabled={disabled || position === 0}
                    onClick={() => move(position, -1)}
                  >
                    ↑
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Move ${column.field} down`}
                    disabled={disabled || position === value.length - 1}
                    onClick={() => move(position, 1)}
                  >
                    ↓
                  </Button>
                  <Button
                    variant="quiet"
                    size="sm"
                    aria-label={`Remove ${column.field}`}
                    disabled={disabled}
                    onClick={() => onChange(value.filter((item) => item.field !== column.field))}
                  >
                    Remove
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <label>
        Add column{' '}
        <select
          value=""
          onChange={(event) => {
            const selected = BANK_FIELDS.find(([field]) => field === event.target.value);
            if (selected) onChange([...value, { field: selected[0], heading: selected[1] }]);
          }}
        >
          <option value="">Select a field</option>
          {unused.map(([field, label]) => (
            <option key={field} value={field}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <p className="text-sm">
        Include beneficiary name, account number, IFSC, amount and payment reference.
      </p>
    </fieldset>
  );
};
