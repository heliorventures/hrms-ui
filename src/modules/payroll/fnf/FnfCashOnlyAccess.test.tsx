// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import { afterEach, expect, it, vi } from 'vitest';

import { FnfWorkspace } from './FnfWorkspace';

vi.mock('./useFnfPermissions', () => ({
  useFnfPermissions: () => ({
    prepare: false,
    approve: false,
    recover: false,
    configure: false,
    cashSettle: true,
  }),
}));
afterEach(cleanup);

it('offers the cash workspace without requesting the broader F&F review list', () => {
  const request = vi.fn();
  render(<FnfWorkspace client={{ request } as unknown as GraphQLClient} />);
  expect(screen.getByRole('button', { name: 'Record F&F cash payment' })).toBeTruthy();
  expect(request).not.toHaveBeenCalled();
});
