import type { TourDefinition } from '../../../guidance/tourTypes';

export const adminHrTimesheetSettingsPageTour: TourDefinition = {
  id: 'admin-hr-timesheet-settings-page',
  routePaths: ['admin/timesheet-settings'],
  steps: [
    {
      id: 'timesheet-settings-adjustment',
      anchor: 'timesheet-settings.tabs',
      title: 'Set the missed punch adjustment window',
      body: 'Missed Punch Rules controls how many calendar days employees may self-add missed punches. Saving affects future adjustment requests. This section is editable for users with the attendance policy or timesheet manage route capability.',
      isVisible: ({ canCapability }) => Boolean(canCapability?.('route.admin.timesheetSettings')),
    },
    {
      id: 'timesheet-settings-locking',
      anchor: 'timesheet-settings.tabs',
      title: 'Control timesheet editing and locks',
      body: 'Timesheet Lock Rules sets the rolling editable week span and whether approved entries are locked from further edits. Saving changes the tenant timesheet policy and requires timesheet manage permission.',
      isVisible: ({ canCapability }) => Boolean(canCapability?.('action.timesheet.manage')),
    },
    {
      id: 'timesheet-settings-projects',
      anchor: 'timesheet-settings.tabs',
      title: 'Maintain company projects',
      body: 'Add a project by name or edit an existing project name. Its system code remains stable in existing entries and assignments. Editing requires timesheet manage permission.',
      isVisible: ({ canCapability }) => Boolean(canCapability?.('action.timesheet.manage')),
    },
    {
      id: 'timesheet-settings-task-types',
      anchor: 'timesheet-settings.tabs',
      title: 'Set project task types',
      body: 'Select a project to add task names or edit existing names. Task codes stay stable in existing entries; editing requires timesheet manage permission.',
      isVisible: ({ canCapability }) => Boolean(canCapability?.('action.timesheet.manage')),
    },
  ],
};
