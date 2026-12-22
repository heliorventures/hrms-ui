// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import PayrollDraftReview from './PayrollDraftReview';

afterEach(cleanup);

it('does not offer payslip generation for an unapproved stored draft', () => {
  render(
    <PayrollDraftReview
      draft={{
        cycle_id: 'cycle',
        revision: 4,
        fingerprint: 'review',
        can_finalize: true,
        employees: [],
      }}
      busy={false}
      onFinalize={vi.fn()}
      onRecalculate={vi.fn()}
    />
  );
  const generate = screen.queryByRole('button', { name: /Finalize.*Lock|Generate payslips/i });
  expect(generate === null || (generate as HTMLButtonElement).disabled).toBe(true);
});

it('offers a separate reasoned approval action without issuing payslips', () => {
  const review = vi.fn();
  const generate = vi.fn();
  render(
    <PayrollDraftReview
      draft={{
        cycle_id: 'cycle',
        revision: 4,
        fingerprint: 'review',
        can_finalize: true,
        employees: [],
        review: {
          status: 'SUBMITTED',
          revision: 4,
          fingerprint: 'review',
          prepared_by: 'maker',
          approved_by: null,
          policy_revision: 0,
          single_operator: false,
          reason: 'submitted muster',
        },
      }}
      busy={false}
      permissions={{ prepare: false, submit: false, approve: true, generate: false, export: false }}
      onReview={review}
      onFinalize={generate}
      onRecalculate={vi.fn()}
    />
  );
  expect(screen.queryByRole('button', { name: 'Submit for approval' })).toBeNull();
  fireEvent.change(screen.getByLabelText('Review reason'), {
    target: { value: 'Reviewed component totals' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Approve and lock revision' }));
  expect(review).toHaveBeenCalledWith('APPROVE', 'Reviewed component totals', []);
  expect(generate).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Generate payslips' })).toHaveProperty(
    'disabled',
    true
  );
});
