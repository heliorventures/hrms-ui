import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';
import Input from '../../../components/common/Input';
import { useExpenseTaxReview, type TaxForm } from '../hooks/useExpenseTaxReview';

type FieldsProps = {
  form: TaxForm;
  change: (key: keyof TaxForm, value: string) => void;
  fields: readonly (readonly [keyof TaxForm, string, string?])[];
};
const Fields = ({ form, change, fields }: FieldsProps) => (
  <>
    {fields.map(([key, label, type]) => (
      <Input
        key={key}
        label={label}
        type={type}
        value={form[key]}
        onChange={(event) => change(key, event.target.value)}
      />
    ))}
  </>
);
const sharedFields = [
  ['year', 'Financial year starting'],
  ['date', 'Effective / settlement value date', 'date'],
  ['reason', 'Audit reason'],
] as const;
const policyFields = [
  ['limit', 'Reviewed annual exempt limit'],
  ['policyRef', 'Policy evidence reference'],
  ['legalRef', 'Legal assessment reference'],
] as const;
const reviewFields = [
  ['taxable', 'Taxable amount'],
  ['exempt', 'Exempt amount supported by evidence'],
  ['assessment', 'Assessment and receipt evidence reference'],
] as const;

const PolicyFields = ({ state }: { state: ReturnType<typeof useExpenseTaxReview> }) => (
  <>
    <label>
      Policy category
      <select
        value={state.form.category}
        onChange={(event) => state.change('category', event.target.value)}
      >
        <option value="">Select category</option>
        {state.data.categories.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name} · revision {item.policy?.revision ?? 0}
          </option>
        ))}
      </select>
    </label>
    <Fields form={state.form} change={state.change} fields={policyFields} />
    <Button disabled={state.busy} onClick={() => void state.save('policy')}>
      Publish policy revision
    </Button>
  </>
);
const DecisionFields = ({ state }: { state: ReturnType<typeof useExpenseTaxReview> }) => (
  <>
    <label>
      Filter claims by category
      <select
        value={state.categoryFilter}
        onChange={(event) => state.filter('category', event.target.value)}
      >
        <option value="">All categories</option>
        {state.data.categories.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
    </label>
    <label>
      Filter claims by review
      <select
        value={state.reviewFilter}
        onChange={(event) => state.filter('review', event.target.value)}
      >
        <option value="ALL">All reviews</option>
        <option value="UNREVIEWED">No recorded review</option>
        <option value="REVIEWED">Has recorded review</option>
      </select>
    </label>
    <label>
      Approved actual claim
      <select
        value={state.form.claim}
        onChange={(event) => state.change('claim', event.target.value)}
      >
        <option value="">Select claim</option>
        {state.data.claims.map((item) => (
          <option key={item.id} value={item.id}>
            {item.title} · ₹{item.approved_amount} · review {item.decision?.revision ?? 0}
          </option>
        ))}
      </select>
    </label>
    <div>
      <Button disabled={state.loading || state.page === 0} onClick={state.previousPage}>
        Previous claims
      </Button>
      <span>Page {state.page + 1}</span>
      <Button disabled={state.loading || !state.data.next_cursor} onClick={state.nextPage}>
        Next claims
      </Button>
    </div>
    <label>
      Settlement route
      <select
        value={state.form.route}
        onChange={(event) => state.change('route', event.target.value)}
      >
        <option value="PAYROLL">Payroll</option>
        <option value="DIRECT">Direct expense payment</option>
        <option value="FNF">Final settlement</option>
      </select>
    </label>
    <Fields form={state.form} change={state.change} fields={reviewFields} />
    <Button disabled={state.busy || state.loading} onClick={() => void state.save('decision')}>
      Save reviewed split and route
    </Button>
  </>
);
export const ExpenseTaxReview = ({
  canReview,
  canConfigure,
}: {
  canReview: boolean;
  canConfigure: boolean;
}) => {
  const state = useExpenseTaxReview();
  return (
    <Card title="Claim tax review">
      <p>
        Approved actual expenses need an effective category policy and an evidenced taxable/exempt
        split. Trip estimates do not create a payable.
      </p>
      {state.message && <p role="status">{state.message}</p>}
      <div className="grid gap-3 md:grid-cols-2">
        <Fields form={state.form} change={state.change} fields={sharedFields} />
        {canConfigure && <PolicyFields state={state} />}
        {canReview && <DecisionFields state={state} />}
      </div>
    </Card>
  );
};
