import type { ProbationPolicyFields, ProbationWorkflow } from './probationPolicyForm';

type Props = {
  fields: ProbationPolicyFields;
  workflows: ProbationWorkflow[];
  onChange: (fields: ProbationPolicyFields) => void;
};
const ProbationWorkflowFields = ({ fields, workflows, onChange }: Props) => (
  <>
    <label>
      Probation duration{' '}
      <select
        value={fields.months}
        onChange={(event) => onChange({ ...fields, months: event.target.value })}
      >
        <option value="3">Three months</option>
        <option value="6">Six months</option>
      </select>
    </label>
    <label>
      Confirmation stages{' '}
      <select
        value={fields.topology}
        onChange={(event) => onChange({ ...fields, topology: event.target.value, workflowId: '' })}
      >
        <option value="HOD_HR">HOD assessment, then HR</option>
        <option value="HR_ONLY">HR only</option>
      </select>
    </label>
    <label>
      Confirmation workflow{' '}
      <select
        value={fields.workflowId}
        onChange={(event) => onChange({ ...fields, workflowId: event.target.value })}
      >
        <option value="">Select a configured workflow</option>
        {workflows
          .filter((workflow) => workflow.topology === fields.topology)
          .map((workflow) => (
            <option key={workflow.id} value={workflow.id}>
              {workflow.name}
            </option>
          ))}
      </select>
    </label>
    <p>
      Workflow administrators can create a matching non-skippable probation workflow in Approval
      Workflows.
    </p>
    <a href="/workplace/workflows?domain=probation">Open probation workflow setup</a>
  </>
);
export default ProbationWorkflowFields;
