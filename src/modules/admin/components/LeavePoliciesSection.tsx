import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import Input from '../../../components/common/Input';
import Modal from '../../../components/common/Modal';
import Select from '../../../components/common/Select';
import Table from '../../../components/common/Table';
import { LeavePolicyHistory } from './LeavePolicyHistory';
import type { AdminLeaveSettingsModel } from '../hooks/useAdminLeaveSettings';
import {
  ACCRUAL_FREQUENCY_OPTIONS,
  formatLeavePolicyAccrual,
  selectFieldClass,
} from '../leaveSettingsUtils';

interface LeavePoliciesSectionProps {
  model: AdminLeaveSettingsModel;
}

const LeavePoliciesSection = ({ model }: LeavePoliciesSectionProps) => (
  <Card>
    <div className="mb-4">
      <Button type="button" variant="primary" className="!text-sm" onClick={model.openNewPolicy}>
        Add Policy
      </Button>
    </div>
    <Table
      data={model.data?.leavePolicies ?? []}
      keyExtractor={(row) => row.id}
      loading={model.loading}
      loadingMessage="Loading Policies..."
      emptyMessage="No Policies."
      columns={[
        {
          key: 'leaveType',
          label: 'Leave Type',
          render: (row) => model.leaveTypeCodeById.get(row.leaveTypeId) ?? 'Unknown leave type',
        },
        { key: 'freq', label: 'Accrual', render: formatLeavePolicyAccrual },
        { key: 'entitlement', label: 'Annual', render: (row) => row.annualEntitlement ?? '-' },
        { key: 'max', label: 'Max Consec.', render: (row) => row.maxConsecutiveDays ?? '-' },
        {
          key: 'actions',
          label: '',
          render: (row) => (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="!py-1 !text-xs"
                onClick={() => model.openEditPolicy(row)}
              >
                Edit
              </Button>
              <LeavePolicyHistory policyId={row.id} leaveTypeId={row.leaveTypeId} />
              <Button
                type="button"
                variant="outline"
                className="!py-1 !text-xs"
                onClick={() => void model.deletePolicy(row.id)}
              >
                Delete
              </Button>
            </div>
          ),
        },
      ]}
    />
    <LeavePolicyModal model={model} />
  </Card>
);

const LeavePolicyModal = ({ model }: LeavePoliciesSectionProps) => {
  const form = model.policyForm;
  return (
    <Modal
      isOpen={model.policyModal}
      onClose={() => model.setPolicyModal(false)}
      title={model.editPolicyId ? 'Edit policy' : 'New policy'}
    >
      <form className="space-y-3" onSubmit={(event) => void model.savePolicy(event)}>
        <Select
          label="Leave type"
          value={form.leaveTypeId}
          onChange={(event) => model.setPolicyForm({ ...form, leaveTypeId: event.target.value })}
          options={(model.data?.leaveTypes ?? []).map((type) => ({
            value: type.id,
            label: `${type.name} (${type.code})`,
          }))}
          required
          fullWidth
        />
        <Input
          label="Applicable To (Optional)"
          value={form.applicableTo}
          onChange={(event) => model.setPolicyForm({ ...form, applicableTo: event.target.value })}
          fullWidth
        />
        <Input
          label="Annual Entitlement (Days)"
          value={form.annual}
          onChange={(event) => model.setPolicyForm({ ...form, annual: event.target.value })}
          fullWidth
        />
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Accrual frequency
        </label>
        <select
          className={selectFieldClass}
          value={form.freq}
          onChange={(event) => model.setPolicyForm({ ...form, freq: event.target.value })}
        >
          {ACCRUAL_FREQUENCY_OPTIONS.map((option) => (
            <option key={option.value || 'none'} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          For days per month, choose Monthly and enter monthly days below.
        </p>
        <Input
          label="Accrual Days (Decimal String)"
          value={form.accrualDays}
          onChange={(event) => model.setPolicyForm({ ...form, accrualDays: event.target.value })}
          fullWidth
        />
        <Input
          label="Max Consecutive Days"
          value={form.maxCons}
          onChange={(event) => model.setPolicyForm({ ...form, maxCons: event.target.value })}
          fullWidth
        />
        <Input
          label="Min Notice Days"
          value={form.minNotice}
          onChange={(event) => model.setPolicyForm({ ...form, minNotice: event.target.value })}
          fullWidth
        />
        <div className="flex gap-2 pt-2">
          <Button type="submit" variant="primary">
            Save
          </Button>
          <Button type="button" variant="outline" onClick={() => model.setPolicyModal(false)}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default LeavePoliciesSection;
