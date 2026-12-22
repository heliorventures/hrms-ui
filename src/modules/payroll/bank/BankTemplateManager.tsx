import { useCallback, useState } from 'react';

import Button from '../../../components/common/Button';
import Card from '../../../components/common/Card';

import type { BankApi } from './bankApi';
import type { BankTemplate } from './bankModel';
import { BankTemplateEditor } from './BankTemplateEditor';
import { useBankQuery } from './useBankQuery';

export const BankTemplateManager = ({ api }: { api: BankApi }) => {
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<BankTemplate | null>(null);
  const [notice, setNotice] = useState('');
  const load = useCallback(() => {
    void revision;
    return api.templates();
  }, [api, revision]);
  const result = useBankQuery(load);
  const saved = (message: string) => {
    setNotice(message);
    setSelected(null);
    setRevision((old) => old + 1);
  };
  return (
    <div className="space-y-3">
      <Card title="Bank CSV templates">
        <p>
          Match the file columns to your bank’s accepted CSV. Confirm the format with your bank
          before using it.
        </p>
        {result.error && <p role="alert">{result.error}</p>}
        {notice && <p role="status">{notice}</p>}
        <Button
          variant="outline"
          onClick={() => {
            setSelected(null);
            setRevision((old) => old + 1);
          }}
        >
          New template
        </Button>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Version</th>
                <th scope="col">Available</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {result.data?.map((template) => (
                <tr key={template.id}>
                  <td>{template.name}</td>
                  <td>{template.revision}</td>
                  <td>{template.enabled ? 'Yes' : 'No'}</td>
                  <td>
                    <Button variant="outline" onClick={() => setSelected(template)}>
                      Edit {template.name}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {result.loading && <p role="status">Loading templates…</p>}
      </Card>
      <BankTemplateEditor
        key={`${selected?.id ?? 'new'}:${selected?.revision ?? revision}`}
        api={api}
        template={selected}
        onSaved={saved}
      />
    </div>
  );
};
