// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { useBankCommand } from './useBankCommand';

afterEach(cleanup);

it('suppresses overlapping commands and ignores a late result after the authorization owner unmounts', async () => {
  let resolve: (value: string) => void = () => undefined;
  const pending = new Promise<string>((done) => {
    resolve = done;
  });
  const operation = vi.fn().mockReturnValue(pending);
  const accepted = vi.fn();
  const { result, unmount } = renderHook(useBankCommand);
  let first: Promise<void> = Promise.resolve();
  act(() => {
    first = result.current.run({ batch: 'first' }, operation, accepted);
  });
  await act(async () => {
    await result.current.run({ batch: 'second' }, operation, accepted);
  });
  expect(operation).toHaveBeenCalledOnce();
  unmount();
  await act(async () => {
    resolve('private bank file');
    await first;
  });
  expect(accepted).not.toHaveBeenCalled();
});
