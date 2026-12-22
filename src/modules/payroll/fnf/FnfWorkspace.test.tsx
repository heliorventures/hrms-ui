// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import { afterEach, expect, it, vi } from 'vitest';

import { FnfWorkspace } from './FnfWorkspace';

vi.mock('./useFnfPermissions', () => ({
  useFnfPermissions: () => ({ prepare: true, approve: false, recover: false, configure: false }),
}));
vi.mock('./FnfCaseWorkspace', () => ({ FnfCaseWorkspace: () => null }));
vi.mock('./FnfPolicyEditor', () => ({ FnfPolicyEditor: () => null }));
afterEach(cleanup);

it('does not show a former company separation list after a late response', async () => {
  let finish: ((value: unknown) => void) | undefined;
  const pending = new Promise((resolve) => {
    finish = resolve;
  });
  const firstRequest = vi.fn().mockReturnValue(pending);
  const secondRequest = vi
    .fn()
    .mockResolvedValue({ fnfFinancialCases: { nodes: [], endCursor: null, hasNextPage: false } });
  const first = { request: firstRequest } as unknown as GraphQLClient;
  const second = { request: secondRequest } as unknown as GraphQLClient;
  const view = render(<FnfWorkspace client={first} />);
  await waitFor(() => expect(firstRequest).toHaveBeenCalledOnce());
  view.rerender(<FnfWorkspace client={second} />);
  await waitFor(() => expect(secondRequest).toHaveBeenCalledOnce());
  await act(async () => {
    finish?.({
      fnfFinancialCases: {
        nodes: [
          {
            separationId: 'old',
            employeeCode: 'OLD',
            employeeName: 'Former employee',
            status: 'APPROVED',
          },
        ],
        endCursor: null,
        hasNextPage: false,
      },
    });
    await pending;
  });
  expect(screen.queryByRole('option', { name: /Former employee/ })).toBeNull();
});
