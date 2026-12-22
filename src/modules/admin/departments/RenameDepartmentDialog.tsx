import { useState } from 'react';

import { RenameDepartmentDocument } from '../../../api/departments/graphql';
import Button from '../../../components/common/Button';
import FeedbackToast from '../../../components/common/FeedbackToast';
import Input from '../../../components/common/Input';
import Modal from '../../../components/common/Modal';
import { useCompanyMutation } from '../useCompanyMutation';

const RenameDepartmentDialog = ({
  department,
  onClose,
  onSaved,
}: {
  department: { id: string; name: string; code: string };
  onClose: () => void;
  onSaved: () => void;
}) => {
  const [name, setName] = useState(department.name);
  const mutation = useCompanyMutation();
  return (
    <Modal isOpen title="Edit department name" onClose={onClose} isDismissible={!mutation.busy}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void (async () => {
            if (
              await mutation.run(RenameDepartmentDocument, { id: department.id, name: name.trim() })
            )
              onSaved();
          })();
        }}
      >
        <Input
          label="Department name"
          value={name}
          maxLength={255}
          required
          disabled={mutation.busy}
          onChange={(event) => setName(event.target.value)}
          fullWidth
        />
        <p className="text-xs text-gray-500">System code: {department.code}</p>
        {mutation.error ? <FeedbackToast variant="error">{mutation.error}</FeedbackToast> : null}
        <div className="flex gap-3">
          <Button type="submit" disabled={mutation.busy || !name.trim()}>
            Save name
          </Button>
          <Button type="button" variant="outline" disabled={mutation.busy} onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default RenameDepartmentDialog;
