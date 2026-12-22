import Button from '../../../components/common/Button';
import Input from '../../../components/common/Input';

import { VISIBLE_PAGE_SIZE, type TimesheetCatalogueModel } from './useTimesheetCatalogue';

interface CatalogueContentProps {
  model: TimesheetCatalogueModel;
  kind: 'projects' | 'tasks';
  canManage: boolean;
}

export const TimesheetCatalogueRows = ({ model, kind, canManage }: CatalogueContentProps) => {
  const { loading, rows, currentPage, pageCount, busy, setEditing, setName, setPage } = model;
  if (loading) return <p>Loading catalogue...</p>;
  if (rows.length === 0) return <p>No {kind} found.</p>;
  return (
    <>
      <table className="w-full text-left text-sm">
        <thead>
          <tr>
            <th>Name</th>
            <th>System code</th>
            {canManage && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {rows
            .slice(currentPage * VISIBLE_PAGE_SIZE, (currentPage + 1) * VISIBLE_PAGE_SIZE)
            .map((item) => (
              <tr key={item.code}>
                <td>{item.name}</td>
                <td>{item.code}</td>
                {canManage && (
                  <td>
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setEditing(item.code);
                        setName(item.name);
                      }}
                    >
                      Edit name
                    </Button>
                  </td>
                )}
              </tr>
            ))}
        </tbody>
      </table>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          disabled={currentPage === 0 || busy}
          onClick={() => setPage(currentPage - 1)}
        >
          Previous
        </Button>
        <span>
          Page {currentPage + 1} of {pageCount}
        </span>
        <Button
          type="button"
          disabled={currentPage + 1 >= pageCount || busy}
          onClick={() => setPage(currentPage + 1)}
        >
          Next
        </Button>
      </div>
    </>
  );
};

const getSaveLabel = (busy: boolean, editing: string | null) => {
  if (busy) return 'Saving...';
  return editing ? 'Save name' : 'Add';
};

export const TimesheetCatalogueForm = ({
  model,
  kind,
}: Pick<CatalogueContentProps, 'model' | 'kind'>) => {
  const { editing, name, setName, busy, project, save, setEditing } = model;
  const itemName = kind === 'projects' ? 'project' : 'task';
  const nameLabel = editing ? 'Edit name' : `New ${itemName} name`;
  const saveLabel = getSaveLabel(busy, editing);
  return (
    <form className="max-w-md space-y-3" onSubmit={(event) => void save(event)}>
      <Input
        label={nameLabel}
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={500}
        required
        disabled={busy || (kind === 'tasks' && !project)}
        fullWidth
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={busy || !name.trim() || (kind === 'tasks' && !project)}>
          {saveLabel}
        </Button>
        {editing && (
          <Button
            type="button"
            disabled={busy}
            onClick={() => {
              setEditing(null);
              setName('');
            }}
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
};
