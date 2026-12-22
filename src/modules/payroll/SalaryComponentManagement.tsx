import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  InitializeStandardSalaryComponentsDocument,
  RenameSalaryComponentDocument,
} from '../../api/graphql/graphql';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import { useGraphClient } from '../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../utils/graphqlUserMessage';

import type { BoardResult } from './payrollCompensationTypes';

interface SalaryComponentManagementProps {
  board: BoardResult | null;
  busy: boolean;
  loading: boolean;
  onRefresh: () => Promise<void>;
  children: ReactNode;
}

const useSalaryComponentManagement = (onRefresh: () => Promise<void>) => {
  const client = useGraphClient('client');
  const owner = useMemo(() => ({ client }), [client]);
  const currentOwner = useRef<object | null>(owner);
  currentOwner.current = owner;
  useEffect(() => {
    currentOwner.current = owner;
    return () => {
      if (currentOwner.current === owner) currentOwner.current = null;
    };
  }, [owner]);
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [renameError, setRenameError] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const initialize = async () => {
    setInitializing(true);
    setRenameError('');
    try {
      await client.request(InitializeStandardSalaryComponentsDocument);
      if (currentOwner.current !== owner) return;
      await onRefresh();
    } catch (error) {
      if (currentOwner.current === owner) setRenameError(graphQlUserMessage(error));
    } finally {
      if (currentOwner.current === owner) setInitializing(false);
    }
  };
  const rename = async (id: string) => {
    setRenaming(true);
    setRenameError('');
    try {
      await client.request(RenameSalaryComponentDocument, { id, name: editName.trim() });
      if (currentOwner.current !== owner) return;
      await onRefresh();
      setEditing(null);
    } catch (error) {
      if (currentOwner.current === owner) setRenameError(graphQlUserMessage(error));
    } finally {
      if (currentOwner.current === owner) setRenaming(false);
    }
  };
  return {
    editing,
    setEditing,
    editName,
    setEditName,
    renameError,
    renaming,
    initializing,
    initialize,
    rename,
  };
};

const SalaryComponentManagement = ({
  board,
  busy,
  loading,
  onRefresh,
  children,
}: SalaryComponentManagementProps) => {
  const {
    editing,
    setEditing,
    editName,
    setEditName,
    renameError,
    renaming,
    initializing,
    initialize,
    rename,
  } = useSalaryComponentManagement(onRefresh);
  return (
    <Card>
      <div className="mb-4 space-y-2">
        <p className="text-sm text-slate-600">
          Set up standard earning components, including Statutory Bonus, Performance Bonus and Incentives. These three labels and zero rows remain visible. Review company tax and wage-basis settings before using nonzero amounts.
        </p>
        <Button type="button" disabled={busy || initializing} onClick={() => void initialize()}>
          {initializing ? 'Initializing...' : 'Initialize standard payroll components'}
        </Button>
      </div>
      {children}

      {renameError ? (
        <p role="alert" className="text-sm text-red-700">
          {renameError}
        </p>
      ) : null}
      <div className="mt-4 grid gap-2 md:grid-cols-2">
        {(board?.salaryComponents ?? []).map((component) => (
          <div key={component.id} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
            {editing === component.id ? (
              <div className="flex gap-2">
                <input
                  aria-label="Component name"
                  value={editName}
                  maxLength={255}
                  onChange={(event) => setEditName(event.target.value)}
                />
                <Button
                  type="button"
                  disabled={renaming || !editName.trim()}
                  onClick={() => void rename(component.id)}
                >
                  Save name
                </Button>
                <Button type="button" disabled={renaming} onClick={() => setEditing(null)}>
                  Cancel
                </Button>
              </div>
            ) : (
              <>
                <span className="font-medium">{component.name}</span>{' '}
                <Button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setEditing(component.id);
                    setEditName(component.name);
                  }}
                >
                  Edit name
                </Button>
              </>
            )}{' '}
            <span className="text-slate-500">
              {component.code} - {component.componentType}
            </span>
          </div>
        ))}
        {!loading && (board?.salaryComponents ?? []).length === 0 ? (
          <p className="text-sm text-slate-500">No salary components configured.</p>
        ) : null}
      </div>
    </Card>
  );
};

export default SalaryComponentManagement;
