// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import { afterEach, expect, it, vi } from 'vitest';

import { FnfPolicyEditor } from './FnfPolicyEditor';

vi.mock('../../loans/LoanFields', () => ({ default: () => null }));
afterEach(cleanup);

it('does not restore a former company policy after its request finishes late', async () => {
  let finish: ((value: unknown) => void) | undefined;
  const pending = new Promise((resolve) => {
    finish = resolve;
  });
  const request = vi.fn().mockReturnValue(pending);
  const first = { request } as unknown as GraphQLClient;
  const second = { request: vi.fn() } as unknown as GraphQLClient;
  const view = render(<FnfPolicyEditor client={first} />);
  fireEvent.change(screen.getByLabelText('Effective from / policy review date'), {
    target: { value: '2026-12-01' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Load current revision' }));
  await waitFor(() => expect(request).toHaveBeenCalledOnce());
  view.rerender(<FnfPolicyEditor client={second} />);
  await act(async () => {
    finish?.({ fnfPolicy: { latestRevision: 13, leaveTypes: [], policy: null } });
    await pending;
  });
  expect(screen.queryByText(/Latest published revision 13/)).toBeNull();
});
