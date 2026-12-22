import { describe, expect, it } from 'vitest';

import { resolveTimesheetTaskName } from './timesheetTaskNames';

describe('resolveTimesheetTaskName', () => {
  it.each(['__proto__', 'constructor', 'toString'])(
    'keeps the raw task code %s without a stored name',
    (code) => {
      expect(resolveTimesheetTaskName({ PROJECT: {} }, 'PROJECT', code)).toBe(code);
    }
  );

  it.each(['__proto__', 'constructor', 'toString'])('ignores inherited project %s', (project) => {
    expect(resolveTimesheetTaskName({}, project, 'name')).toBe('name');
  });

  it('uses own data properties for prototype-like project and task codes', () => {
    const tasks = Object.fromEntries([['__proto__', 'Legacy task']]);
    const names = Object.fromEntries([['constructor', tasks]]);
    expect(resolveTimesheetTaskName(names, 'constructor', '__proto__')).toBe('Legacy task');
  });
});
