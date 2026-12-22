import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import FeedbackToast from '../../../components/common/FeedbackToast';
import Table from '../../../components/common/Table';

import AssetPager from './AssetPager';
import AssetSectionToolbar from './AssetSectionToolbar';
import AssetStatusBadge from './AssetStatusBadge';
import type { AssetAssignmentRow, AssetPageInfo, PageFilter } from './assetTypes';

interface AssetAllocationsSectionProps {
  rows: AssetAssignmentRow[];
  filter: PageFilter;
  pageInfo: AssetPageInfo;
  loading: boolean;
  error?: string | null;
  canManage: boolean;
  canReadInventory: boolean;
  onFilterChange: (filter: PageFilter) => void;
  onAssign: () => void;
  onReturn: (row: AssetAssignmentRow) => void;
  onAccept: (allocationId: string) => Promise<boolean>;
  busyAction: string | null;
}

export default function AssetAllocationsSection(props: AssetAllocationsSectionProps) {
  const columns = [
    {
      key: 'assetName',
      label: 'Asset',
      render: (row: AssetAssignmentRow) => (
        <div>
          <p className="font-medium">{row.assetName}</p>
          <p className="text-xs text-slate-500">
            {[row.assetTag && `Tag ${row.assetTag}`, row.serialNumber && `S/N ${row.serialNumber}`]
              .filter(Boolean)
              .join(' · ') || 'No tag or serial number'}
          </p>
        </div>
      ),
    },
    ...(props.canReadInventory
      ? [
          {
            key: 'employee',
            label: 'Employee',
            render: (row: AssetAssignmentRow) => (
              <div>
                <p>{row.employeeName || 'Unknown employee'}</p>
                {row.employeeCode ? (
                  <p className="text-xs text-slate-500">{row.employeeCode}</p>
                ) : null}
              </div>
            ),
          },
        ]
      : []),
    { key: 'allocatedOn', label: 'Allocated on' },
    {
      key: 'acceptedAt',
      label: 'Acceptance',
      render: (row: AssetAssignmentRow) =>
        row.acceptedAt ? `Accepted ${row.acceptedAt}` : 'Pending',
    },
    {
      key: 'expectedReturnOn',
      label: 'Expected return',
      render: (row: AssetAssignmentRow) => row.expectedReturnOn || '—',
    },
    {
      key: 'status',
      label: 'Status',
      render: (row: AssetAssignmentRow) => <AssetStatusBadge status={row.status} />,
    },
    ...(props.canManage
      ? [
          {
            key: 'actions',
            label: 'Actions',
            render: (row: AssetAssignmentRow) => (
              <Button size="sm" variant="outline" onClick={() => props.onReturn(row)}>
                Record return
              </Button>
            ),
          },
        ]
      : []),
    ...(!props.canReadInventory
      ? [
          {
            key: 'accept',
            label: 'Acceptance action',
            render: (row: AssetAssignmentRow) =>
              row.acceptedAt ? null : (
                <Button
                  size="sm"
                  disabled={props.busyAction === `accept-${row.id}`}
                  onClick={() => void props.onAccept(row.id)}
                >
                  Accept
                </Button>
              ),
          },
        ]
      : []),
  ];
  return (
    <Card>
      <AssetSectionToolbar
        search={props.filter.search}
        placeholder="Asset, tag, serial, or employee"
        loading={props.loading}
        actionLabel={props.canManage ? 'Assign Asset' : undefined}
        actionAnchor="assets.assignment-action"
        onAction={props.onAssign}
        onSearch={(search) => props.onFilterChange({ ...props.filter, page: 1, search })}
      />
      {props.error ? (
        <FeedbackToast variant={'error'} messageKey={props.error}>
          {props.error}
        </FeedbackToast>
      ) : null}
      <Table
        data={props.rows}
        columns={columns}
        keyExtractor={(row) => row.id}
        loading={props.loading && props.rows.length === 0}
        emptyMessage="No active asset assignments found."
      />
      <AssetPager
        pageInfo={props.pageInfo}
        loading={props.loading}
        onPageChange={(page) => props.onFilterChange({ ...props.filter, page })}
      />
    </Card>
  );
}
