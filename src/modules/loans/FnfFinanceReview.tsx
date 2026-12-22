import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import { useGraphClient } from '../../hooks/useGraphClient';
import { FnfCaseWorkspace } from '../payroll/fnf/FnfCaseWorkspace';

interface Props {
  separationId: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}
const FnfFinanceReview = ({ separationId, onClose }: Props) => {
  const client = useGraphClient();
  return (
    <Modal isOpen title="Full and final financial statement" size="xl" onClose={onClose}>
      <FnfCaseWorkspace client={client} separationId={separationId} />
      <div className="flex justify-end">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  );
};
export default FnfFinanceReview;
