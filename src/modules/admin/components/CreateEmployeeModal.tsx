import Button from '../../../components/common/Button';
import FeedbackToast from '../../../components/common/FeedbackToast';
import Modal from '../../../components/common/Modal';
import { UI_ACTION_TEXT, UI_STATUS_TEXT } from '../../../constants/uiText';

import { EmployeeCreateIdentity, EmployeeCreateOrganization } from './EmployeeCreateFields';
import EmployeeCreateLogin from './EmployeeCreateLogin';
import { useCreateEmployeeForm, type CreateEmployeeModalProps } from './useCreateEmployeeForm';

const CreateEmployeeModal = (props: CreateEmployeeModalProps) => {
  const form = useCreateEmployeeForm(props);
  return (
    <Modal
      isOpen={props.isOpen}
      isDismissible={!form.submitting}
      onClose={form.close}
      title="Add Employee"
      size="lg"
      footer={
        <>
          <Button type="button" variant="outline" onClick={form.close} disabled={form.submitting}>
            {UI_ACTION_TEXT.cancel}
          </Button>
          <Button
            type="submit"
            form="create-employee-form"
            variant="primary"
            disabled={form.submitting}
          >
            {form.submitting ? UI_STATUS_TEXT.creating : UI_ACTION_TEXT.create}
          </Button>
        </>
      }
    >
      <form
        id="create-employee-form"
        onSubmit={(event) => void form.submit(event)}
        className="space-y-3"
        autoComplete="off"
      >
        {form.error && (
          <FeedbackToast variant="error" messageKey={form.error}>
            {form.error}
          </FeedbackToast>
        )}
        {form.directory.error && (
          <FeedbackToast variant="error" messageKey={form.directory.error}>
            {form.directory.error}
          </FeedbackToast>
        )}
        <fieldset disabled={form.submitting} className="space-y-3">
          <EmployeeCreateIdentity
            values={form.values}
            update={form.update}
            overrideCode={form.overrideCode}
          />
          <EmployeeCreateOrganization
            values={form.values}
            update={form.update}
            directory={form.directory}
          />
          <EmployeeCreateLogin
            values={form.values}
            update={form.update}
            manageLogin={form.manageLogin}
            roles={form.directory.roles}
          />
        </fieldset>
      </form>
    </Modal>
  );
};
export default CreateEmployeeModal;
