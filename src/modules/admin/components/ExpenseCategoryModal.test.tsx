// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import ExpenseCategoryModal from './ExpenseCategoryModal';

afterEach(cleanup);
it('does not ask for a code when creating a category', () => {
  render(
    <ExpenseCategoryModal
      open
      editId={null}
      form={{ name: '', code: '', maxAmountPerClaim: '' }}
      saving={false}
      onClose={vi.fn()}
      onSubmit={vi.fn()}
      onChange={vi.fn()}
    />
  );
  expect(screen.getByLabelText('Display Name')).toBeTruthy();
  expect(screen.queryByLabelText('Code')).toBeNull();
});
