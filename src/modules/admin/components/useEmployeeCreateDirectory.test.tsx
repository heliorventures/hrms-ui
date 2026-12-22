// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { useEmployeeCreateDirectory } from './useEmployeeCreateDirectory';

const client = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('../../../hooks/useGraphClient', () => ({ useGraphClient: () => client }));
afterEach(() => {
  cleanup();
  client.request.mockReset();
});

it('keeps the current directory when an earlier login-authority request finishes late', async () => {
  const row = (title: string) => ({
    designations: [{ id: title, title }],
    employees: [],
    tenantDirectoryRoles: [{ id: 'old-role', name: 'Former authority', isSystemRole: false }],
  });
  let finish: ((value: ReturnType<typeof row>) => void) | undefined;
  client.request
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        })
    )
    .mockResolvedValueOnce({ ...row('Current title'), tenantDirectoryRoles: [] });
  const hook = renderHook(({ manageLogin }) => useEmployeeCreateDirectory(true, manageLogin), {
    initialProps: { manageLogin: true },
  });
  await waitFor(() => expect(finish).toBeTypeOf('function'));
  hook.rerender({ manageLogin: false });
  await waitFor(() =>
    expect(hook.result.current.designations.some(({ label }) => label === 'Current title')).toBe(
      true
    )
  );
  await act(async () => {
    finish?.(row('Former title'));
    await Promise.resolve();
  });
  expect(hook.result.current.designations.some(({ label }) => label === 'Current title')).toBe(
    true
  );
  expect(hook.result.current.roles.some(({ label }) => label === 'Former authority')).toBe(false);
});
