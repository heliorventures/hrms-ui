import type { Candidate, SelectedCandidate, SelectedCandidates } from './bankModel';

export const BankCandidateTable = ({
  candidates,
  selected,
  onChange,
  disabled,
}: {
  candidates: Candidate[];
  selected: SelectedCandidates;
  onChange: (value: SelectedCandidates) => void;
  disabled: boolean;
}) => {
  const update = (item: Candidate, values: Partial<SelectedCandidate>) =>
    onChange({
      ...selected,
      [item.liabilityId]: {
        ...item,
        amount: item.available,
        beneficiaryName: item.name,
        ...selected[item.liabilityId],
        ...values,
      },
    });
  const toggle = (item: Candidate, checked: boolean) => {
    if (checked) update(item, {});
    else {
      const copy = { ...selected };
      delete copy[item.liabilityId];
      onChange(copy);
    }
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <caption className="text-left">Outstanding generated salary payments</caption>
        <thead>
          <tr>
            <th scope="col">Select</th>
            <th scope="col">Employee</th>
            <th scope="col">Bank account</th>
            <th scope="col">Beneficiary name</th>
            <th scope="col">Available (INR)</th>
            <th scope="col">Pay (INR)</th>
            <th scope="col">Review</th>
          </tr>
        </thead>
        <tbody>
          {candidates.map((item) => {
            const choice = selected[item.liabilityId];
            return (
              <tr key={item.liabilityId}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Select ${item.employeeCode}`}
                    disabled={disabled || Boolean(item.blockedReason)}
                    checked={Boolean(choice)}
                    onChange={(event) => toggle(item, event.target.checked)}
                  />
                </td>
                <td>
                  {item.employeeCode} · {item.name}
                </td>
                <td>
                  {item.maskedAccount} · {item.ifsc}
                </td>
                <td>
                  <input
                    aria-label={`Beneficiary for ${item.employeeCode}`}
                    value={choice?.beneficiaryName ?? item.name}
                    disabled={disabled || !choice}
                    onChange={(event) => update(item, { beneficiaryName: event.target.value })}
                  />
                </td>
                <td>{item.available}</td>
                <td>
                  <input
                    aria-label={`Payment for ${item.employeeCode}`}
                    value={choice?.amount ?? item.available}
                    disabled={disabled || !choice}
                    inputMode="decimal"
                    onChange={(event) => update(item, { amount: event.target.value })}
                  />
                </td>
                <td>{item.blockedReason ?? 'Check beneficiary name against the bank account'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
