import { useState } from 'react';

import {
  CreateDepartmentDocument,
  type CreateDepartmentInput,
} from '../../../api/departments/graphql';
import Button from '../../../components/common/Button';
import FeedbackToast from '../../../components/common/FeedbackToast';
import Input from '../../../components/common/Input';
import Modal from '../../../components/common/Modal';
import { useCompanyMutation } from '../useCompanyMutation';

import DepartmentParentPicker, { type DepartmentChoice } from './DepartmentParentPicker';

interface Props {
  onClose: () => void;
  onCreated: () => void;
}
const CreateDepartmentDialog = ({ onClose, onCreated }: Props) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [parent, setParent] = useState<DepartmentChoice | null>(null);
  const mutation = useCompanyMutation();
  const save = async () => {
    const input: CreateDepartmentInput = {
      name: name.trim(),
      code: code.trim(),
      parentDepartmentId: parent?.id ?? null,
    };
    if (await mutation.run(CreateDepartmentDocument, { input })) onCreated();
  };
  return (
    <Modal isOpen title="Create department" onClose={onClose} isDismissible={!mutation.busy}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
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
        <Input
          label="Department code"
          value={code}
          maxLength={50}
          required
          disabled={mutation.busy}
          onChange={(event) => setCode(event.target.value)}
          description="A unique code, such as HR or ENG. Codes are saved in uppercase."
          fullWidth
        />
        <DepartmentParentPicker selected={parent} onSelect={setParent} disabled={mutation.busy} />
        {mutation.error ? <FeedbackToast variant="error">{mutation.error}</FeedbackToast> : null}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={mutation.busy || !name.trim() || !code.trim()}>
            {mutation.busy ? 'Saving department...' : 'Save department'}
          </Button>
          <Button type="button" variant="outline" disabled={mutation.busy} onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
};
export default CreateDepartmentDialog;
