// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Candidates } from './fnfModel';
import { FnfValuationForm } from './FnfValuationForm';

vi.mock('../../loans/LoanFields', () => ({
  default: ({
    values,
    onChange,
  }: {
    values: Record<string, string>;
    onChange: (key: string, value: string) => void;
  }) => (
    <input
      aria-label="Encashment days"
      value={values.days}
      onChange={(event) => onChange('days', event.target.value)}
    />
  ),
}));
afterEach(cleanup);
const candidates: Candidates = {
  valuations: [],
  liabilities: [],
  stage: null,
  leaveTypes: [],
  payrollContext: { recentIssuedPayslips: [] },
};
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
};
const basisReply = { fnfValuationBasis: { grossMinor: 12300 } };
const preview = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: 'Preview actual basis' });
const propose = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: 'Propose for independent approval' });

describe('FNF valuation request ownership', () => {
  it('discards a pending basis reply after the entered source changes', async () => {
    const pending = deferred<typeof basisReply>();
    const request = vi.fn().mockReturnValue(pending.promise);
    render(
      <FnfValuationForm
        client={{ request } as unknown as GraphQLClient}
        separationId="separation-a"
        date="2026-12-18"
        candidates={candidates}
        onSaved={vi.fn()}
      />
    );
    fireEvent.click(preview());
    fireEvent.change(screen.getByLabelText('Encashment days'), { target: { value: '2' } });
    await act(async () => {
      pending.resolve(basisReply);
      await pending.promise;
    });
    expect(screen.queryByText(/Authoritative gross/)).toBeNull();
    expect(propose().disabled).toBe(true);
  });

  it.each(['client', 'separation', 'date'] as const)(
    'discards the old %s preview and permits a fresh request',
    async (changed) => {
      const pending = deferred<typeof basisReply>();
      const request = vi.fn().mockReturnValue(pending.promise);
      const client = { request } as unknown as GraphQLClient;
      const fresh = {
        request: vi.fn().mockResolvedValue({ fnfValuationBasis: { grossMinor: 45600 } }),
      } as unknown as GraphQLClient;
      const props = {
        client,
        separationId: 'separation-a',
        date: '2026-12-18',
        candidates,
        onSaved: vi.fn(),
      };
      const view = render(<FnfValuationForm {...props} />);
      fireEvent.click(preview());
      view.rerender(
        <FnfValuationForm
          {...props}
          client={changed === 'client' ? fresh : client}
          separationId={changed === 'separation' ? 'separation-b' : props.separationId}
          date={changed === 'date' ? '2026-12-19' : props.date}
        />
      );
      expect(preview().disabled).toBe(false);
      await act(async () => {
        pending.resolve(basisReply);
        await pending.promise;
      });
      expect(screen.queryByText(/Authoritative gross/)).toBeNull();
      expect(propose().disabled).toBe(true);
    }
  );

  it('invalidates a completed basis when the owning separation changes', async () => {
    const request = vi.fn().mockResolvedValue(basisReply);
    const props = {
      client: { request } as unknown as GraphQLClient,
      separationId: 'separation-a',
      date: '2026-12-18',
      candidates,
      onSaved: vi.fn(),
    };
    const view = render(<FnfValuationForm {...props} />);
    fireEvent.click(preview());
    await waitFor(() => expect(propose().disabled).toBe(false));
    view.rerender(<FnfValuationForm {...props} separationId="separation-b" />);
    expect(screen.queryByText(/Authoritative gross/)).toBeNull();
    expect(propose().disabled).toBe(true);
  });

  it('does not refresh a new owning case after an earlier proposal resolves', async () => {
    const saved = deferred<object>();
    const request = vi.fn().mockResolvedValueOnce(basisReply).mockReturnValueOnce(saved.promise);
    const onSaved = vi.fn().mockResolvedValue(undefined);
    const props = {
      client: { request } as unknown as GraphQLClient,
      separationId: 'separation-a',
      date: '2026-12-18',
      candidates,
      onSaved,
    };
    const view = render(<FnfValuationForm {...props} />);
    fireEvent.click(preview());
    await waitFor(() => expect(propose().disabled).toBe(false));
    fireEvent.click(propose());
    view.rerender(<FnfValuationForm {...props} separationId="separation-b" />);
    await act(async () => {
      saved.resolve({});
      await saved.promise;
    });
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.queryByText(/Valuation proposed/)).toBeNull();
  });

  it('admits one preview while the same current request is already pending', () => {
    const pending = deferred<typeof basisReply>();
    const request = vi.fn().mockReturnValue(pending.promise);
    render(
      <FnfValuationForm
        client={{ request } as unknown as GraphQLClient}
        separationId="separation-a"
        date="2026-12-18"
        candidates={candidates}
        onSaved={vi.fn()}
      />
    );
    const button = preview();
    act(() => {
      button.click();
      button.click();
    });
    expect(request).toHaveBeenCalledTimes(1);
  });
});

describe('FNF valuation source revision', () => {
  it('proposes against the exact selected source and kind revision', async () => {
    const source = (kind: string, sourceKey: string, revision: number) => ({
      valuation: {
        id: `${kind}-${sourceKey}`,
        revision,
        kind,
        gross_minor: 0,
        withholding_minor: 0,
        source_version: 'immutable-source',
        created_by: 'preparer',
        basis: { source_key: sourceKey },
      },
      approval: null,
    });
    const request = vi.fn().mockResolvedValueOnce(basisReply).mockResolvedValueOnce({});
    const onSaved = vi.fn().mockResolvedValue(undefined);
    render(
      <FnfValuationForm
        client={{ request } as unknown as GraphQLClient}
        separationId="separation-a"
        date="2026-12-18"
        candidates={{
          ...candidates,
          valuations: [
            source('OTHER_PAYMENT', 'NONE', 91),
            source('LEAVE_ENCASHMENT', 'LEAVE:another-type', 12),
            source('LEAVE_ENCASHMENT', 'NONE', 7),
          ],
        }}
        onSaved={onSaved}
      />
    );
    fireEvent.click(preview());
    await waitFor(() => expect(propose().disabled).toBe(false));
    fireEvent.click(propose());
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(request.mock.calls[1][1]).toMatchObject({
      expectedRevision: 7,
      input: {
        separationId: 'separation-a',
        kind: 'LEAVE_ENCASHMENT',
        leaveTypeId: null,
      },
    });
  });
});
