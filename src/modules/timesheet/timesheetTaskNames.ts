export type TimesheetTaskNames = Partial<Record<string, Partial<Record<string, string>>>>;

export function resolveTimesheetTaskName(
  names: TimesheetTaskNames,
  projectCode: string | null | undefined,
  taskCode: string
): string {
  const project = projectCode?.trim() ?? '';
  if (!Object.prototype.hasOwnProperty.call(names, project)) return taskCode;
  const projectNames = names[project];
  if (!projectNames || !Object.prototype.hasOwnProperty.call(projectNames, taskCode))
    return taskCode;
  const name = projectNames[taskCode];
  return typeof name === 'string' ? name : taskCode;
}
