import { expect, it } from 'vitest';

import { probationStageChoices, validProbationOrder } from './probationWorkflowSetup';
import { workflowTypesForDomain } from './workflowSetup';

const hod = {
  id: 'hod',
  sequenceOrder: 1,
  approverPermission: 'employee:probation_hod',
  approverType: 'PERMISSION',
  canSkip: false,
};
const hr = {
  id: 'hr',
  sequenceOrder: 2,
  approverPermission: 'employee:probation_hr',
  approverType: 'PERMISSION',
  canSkip: false,
};
it('exposes probation as a configuration domain', () => {
  expect(workflowTypesForDomain('probation').map((type) => type.value)).toEqual([
    'PROBATION_CONFIRMATION',
  ]);
});
it('lets the administrator choose HR only or HOD followed by HR', () => {
  expect(probationStageChoices([]).map((choice) => choice.value)).toEqual([
    'employee:probation_hod',
    'employee:probation_hr',
  ]);
  expect(probationStageChoices([hod]).map((choice) => choice.value)).toEqual([
    'employee:probation_hr',
  ]);
  expect(probationStageChoices([hr])).toEqual([]);
  expect(probationStageChoices([hr, hod])).toEqual([]);
});
it('accepts only the reviewed stage order and rejects duplicates, reverse order and foreign steps', () => {
  expect(validProbationOrder([hod, hr], ['hod', 'hr'])).toBe(true);
  expect(validProbationOrder([hr], ['hr'])).toBe(true);
  expect(validProbationOrder([hod], ['hod'])).toBe(false);
  expect(validProbationOrder([{ ...hr, canSkip: true }], ['hr'])).toBe(false);
  expect(validProbationOrder([hod, hr], ['hr', 'hod'])).toBe(false);
  expect(validProbationOrder([hod, hr], ['hod', 'hod'])).toBe(false);
  expect(validProbationOrder([hod, hr], ['hod', 'foreign'])).toBe(false);
});
