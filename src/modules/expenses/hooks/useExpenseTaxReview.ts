import { useEffect, useState } from 'react';

import {
  ExpenseTaxWorkbenchDocument,
  PublishExpenseTaxPolicyDocument,
  ReviewExpenseTaxDocument,
} from '../../../api/graphql/graphql';
import { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

type Category = {
  id: string;
  name: string;
  policy?: { revision: number } | null;
  effective_policy?: { revision: number } | null;
};
type Claim = {
  id: string;
  category_id: string;
  title: string;
  approved_amount: string;
  decision?: { revision: number };
};
type Cursor = { date: string; id: string };
type Workbench = {
  categories: Category[];
  claims: Claim[];
  next_cursor?: Cursor | null;
  basis_date?: string | null;
};
export type TaxForm = {
  category: string;
  claim: string;
  date: string;
  year: string;
  limit: string;
  taxable: string;
  exempt: string;
  route: string;
  policyRef: string;
  legalRef: string;
  assessment: string;
  reason: string;
};
const minor = (text: string) => {
  if (!/^\d+(\.\d{1,2})?$/.test(text) || text.length > 18)
    throw new Error('Enter an exact nonnegative amount with at most two decimal places.');
  const [whole, fraction = ''] = text.split('.');
  const value = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (value > 100_000_000_000_000n) throw new Error('Amount exceeds the supported range.');
  return Number(value);
};
const policyInput = (form: TaxForm, data: Workbench) => {
  const selected = data.categories.find((item) => item.id === form.category);
  if (!selected || form.policyRef.trim().length < 5 || form.legalRef.trim().length < 5)
    throw new Error('Select a category and record the reviewed policy and legal references.');
  return {
    expectedRevision: selected.policy?.revision ?? 0,
    input: {
      category_id: form.category,
      fiscal_year: Number(form.year),
      effective_from: form.date,
      effective_until: null,
      jurisdiction: 'IN',
      currency: 'INR',
      exempt_limit_minor: minor(form.limit),
      receipt_required: true,
      policy_reference: form.policyRef,
      legal_reference: form.legalRef,
      reason: form.reason,
    },
  };
};
const decisionInput = (form: TaxForm, data: Workbench) => {
  const selected = data.claims.find((item) => item.id === form.claim);
  const policy = data.categories.find(
    (item) => item.id === selected?.category_id
  )?.effective_policy;
  if (!selected || !policy || data.basis_date !== form.date || form.assessment.trim().length < 5)
    throw new Error(
      'Select an approved actual claim with a published policy and enter its assessment evidence.'
    );
  return {
    expectedRevision: selected.decision?.revision ?? 0,
    input: {
      expense_id: form.claim,
      policy_revision: policy.revision,
      fiscal_year: Number(form.year),
      basis_date: form.date,
      payment_route: form.route,
      taxable_minor: minor(form.taxable),
      exempt_minor: minor(form.exempt),
      evidence: { assessment_reference: form.assessment },
      reason: form.reason,
    },
  };
};
export const useExpenseTaxReview = () => {
  const client = useGraphClient('client');
  const [data, setData] = useState<Workbench>({ categories: [], claims: [] });
  const [form, setForm] = useState<TaxForm>({
    category: '',
    claim: '',
    date: '',
    year: '2026',
    limit: '',
    taxable: '',
    exempt: '',
    route: 'PAYROLL',
    policyRef: '',
    legalRef: '',
    assessment: '',
    reason: '',
  });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [reviewFilter, setReviewFilter] = useState('ALL');
  const [cursors, setCursors] = useState<(Cursor | null)[]>([null]);
  const [page, setPage] = useState(0);
  const [reload, setReload] = useState(0);
  const change = (key: keyof TaxForm, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const filter = (kind: 'category' | 'review', value: string) => {
    if (kind === 'category') setCategoryFilter(value);
    else setReviewFilter(value);
    setCursors([null]);
    setPage(0);
    setData((current) => ({ ...current, claims: [], next_cursor: null }));
    change('claim', '');
  };
  const nextPage = () => {
    if (!data.next_cursor) return;
    setCursors((current) => [...current.slice(0, page + 1), data.next_cursor ?? null]);
    setPage((current) => current + 1);
    setData((current) => ({ ...current, claims: [], next_cursor: null }));
    change('claim', '');
  };
  const previousPage = () => {
    setPage((current) => Math.max(0, current - 1));
    setData((current) => ({ ...current, claims: [], next_cursor: null }));
    change('claim', '');
  };
  useEffect(() => {
    let active = true;
    setLoading(true);
    const cursor = cursors[page];
    void client
      .request<{ expenseTaxWorkbench: Workbench }>(ExpenseTaxWorkbenchDocument, {
        categoryId: categoryFilter || null,
        reviewState: reviewFilter,
        afterDate: cursor?.date ?? null,
        afterId: cursor?.id ?? null,
        limit: 200,
        basisDate: /^\d{4}-\d{2}-\d{2}$/.test(form.date) ? form.date : null,
      })
      .then(
        (value) => {
          if (active) {
            setData(value.expenseTaxWorkbench);
            setLoading(false);
          }
        },
        (cause: unknown) => {
          if (active) {
            setMessage(graphQlUserMessage(cause));
            setLoading(false);
          }
        }
      );
    return () => {
      active = false;
    };
  }, [client, categoryFilter, reviewFilter, cursors, page, reload, form.date]);
  const save = async (kind: 'policy' | 'decision') => {
    setBusy(true);
    setMessage('');
    try {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date) || form.reason.trim().length < 5)
        throw new Error('Enter the effective/value date and audit reason.');
      if (kind === 'policy')
        await client.request(PublishExpenseTaxPolicyDocument, policyInput(form, data));
      else await client.request(ReviewExpenseTaxDocument, decisionInput(form, data));
      setReload((current) => current + 1);
      setMessage('Reviewed evidence saved. Recalculate any affected salary draft.');
    } catch (cause) {
      setMessage(graphQlUserMessage(cause));
    } finally {
      setBusy(false);
    }
  };
  return {
    data,
    form,
    message,
    busy,
    loading,
    change,
    save,
    categoryFilter,
    reviewFilter,
    filter,
    page,
    nextPage,
    previousPage,
  };
};
