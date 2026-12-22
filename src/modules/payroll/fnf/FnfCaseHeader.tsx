import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import Input from '../../../components/common/Input';

import type { useFnfCase } from './useFnfCase';

export const FnfCaseHeader = ({ state }: { state: ReturnType<typeof useFnfCase> }) => {
  const stage = state.data?.candidates.stage;
  return (
    <Card title="Full and final financial statement">
      <div className="flex gap-2">
        <Input
          label="Actual settlement value date"
          type="date"
          value={state.date}
          disabled={state.busy}
          onChange={(event) => {
            state.setDate(event.target.value);
            state.setDirty(true);
          }}
        />
        <Button disabled={!state.date || state.busy} onClick={() => void state.run(async () => {})}>
          Load sources and current review
        </Button>
      </div>
      {state.message && <p role="alert">{state.message}</p>}
      {stage && (
        <p role="status">
          Stage: {stage.status} · Revision {stage.revision}
        </p>
      )}
    </Card>
  );
};
