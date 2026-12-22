import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';

import type { BankApi } from './bankApi';
import { BankCandidateTable } from './BankCandidateTable';
import type { BatchDetail } from './bankModel';
import { BankPreparationOptions } from './BankPreparationOptions';
import { useBankPreparation } from './useBankPreparation';

export const BankBatchPrepare = ({
  api,
  month,
  year,
  onPrepared,
}: {
  api: BankApi;
  month: number;
  year: number;
  onPrepared: (batch: BatchDetail) => void;
}) => {
  const state = useBankPreparation(api, month, year, onPrepared);
  const { result, templates, command } = state;
  const error = result.error ?? templates.error ?? command.error;
  return (
    <Card title="Prepare salary bank CSV">
      <div className="space-y-3">
        <p>
          Select the outstanding salary amounts and review the beneficiary names. Preparing a batch
          reserves those amounts for this payment attempt.
        </p>
        {error && <p role="alert">{error}</p>}
        {Boolean(result.data?.legacyReviewCount) && (
          <p role="alert">
            {result.data?.legacyReviewCount} historical payslip(s) require a reviewed payable
            opening before payment can be prepared.
          </p>
        )}
        <BankCandidateTable
          candidates={result.data?.items ?? []}
          selected={state.selected}
          onChange={state.setSelected}
          disabled={command.busy}
        />
        {result.loading && <p role="status">Loading outstanding salaries?</p>}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={!state.after || command.busy}
            onClick={() => state.setAfter(null)}
          >
            First page
          </Button>
          <Button
            variant="outline"
            disabled={!result.data?.next || command.busy}
            onClick={() => state.setAfter(result.data?.next ?? null)}
          >
            Next salaries
          </Button>
          <span>{Object.keys(state.selected).length} selected across pages</span>
        </div>
        <BankPreparationOptions state={state} />
        <Button busy={command.busy} disabled={!state.canPrepare} onClick={state.prepare}>
          Freeze payment batch
        </Button>
      </div>
    </Card>
  );
};
