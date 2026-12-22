// @vitest-environment jsdom

import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { resolveTimesheetTaskName } from './timesheetTaskNames';
import { useTimesheetTaskNames } from './useTimesheetTaskNames';

const client = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('../../hooks/useGraphClient', () => ({ useGraphClient: () => client }));
afterEach(cleanup);

it.each(['__proto__', 'constructor', 'toString'])(
  'loads prototype-like task codes for project %s as own names',
  async (projectCode) => {
    const codes = ['__proto__', 'constructor', 'toString'];
    client.request.mockResolvedValue({
      timesheetTaskCatalogue: codes.map((code) => ({ code, name: `Task ${code}` })),
    });
    const entries = [{ projectCode }];
    const { result } = renderHook(() => useTimesheetTaskNames(entries));
    await waitFor(() => {
      for (const code of codes) {
        expect(resolveTimesheetTaskName(result.current, projectCode, code)).toBe(`Task ${code}`);
      }
    });
  }
);
