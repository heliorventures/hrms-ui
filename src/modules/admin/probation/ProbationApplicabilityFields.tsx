import type { ProbationPolicyFields } from './probationPolicyForm';

type Props = { fields: ProbationPolicyFields; onChange: (fields: ProbationPolicyFields) => void };
const ProbationApplicabilityFields = ({ fields, onChange }: Props) => (
  <>
    <label>
      Probation applies to{' '}
      <select
        value={fields.applicabilityMode}
        onChange={(event) => onChange({ ...fields, applicabilityMode: event.target.value })}
      >
        <option value="">Choose an applicability rule</option>
        <option value="ALL_NEW_HIRES">All new hires</option>
        <option value="NO_NEW_HIRES">No new hires</option>
        <option value="EMPLOYMENT_TYPES">Selected employment types</option>
      </select>
    </label>
    {fields.applicabilityMode === 'EMPLOYMENT_TYPES' ? (
      <>
        <label>
          Applicable employment types{' '}
          <input
            value={fields.employmentTypes}
            onChange={(event) => onChange({ ...fields, employmentTypes: event.target.value })}
            placeholder="For example: PERMANENT, CONTRACT"
          />
        </label>
        <p>
          Separate up to 100 employment types with commas, using up to 100 characters per name.
          Enter names as they appear in employee profiles. Surrounding spaces are ignored. New hires
          must have an employment type so the rule can be evaluated.
        </p>
      </>
    ) : null}
  </>
);
export default ProbationApplicabilityFields;
