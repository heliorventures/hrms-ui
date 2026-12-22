import type { CompOffPolicyForm } from '../compOffPolicyForm';

const CompOffEarningModeControl = ({
  value,
  disabled,
  onChange,
}: {
  value: CompOffPolicyForm['earningApprovalMode'];
  disabled: boolean;
  onChange: (value: CompOffPolicyForm['earningApprovalMode']) => void;
}) => (
  <label className="block space-y-1 text-sm font-medium">
    Earning approval
    <select
      className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 py-2"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as CompOffPolicyForm['earningApprovalMode'])}
    >
      <option value="DISCOVER_THEN_HR_APPROVE">HR approval before days become available</option>
      <option value="AUTO_CREDIT">Credit validated earnings automatically</option>
    </select>
    <span className="block font-normal text-content-secondary">
      Pending earnings cannot be used. Approval of a comp-off leave request remains separate.
      Existing discovered earnings keep their earning mode; changes apply to newly discovered dates.
    </span>
  </label>
);
export default CompOffEarningModeControl;
