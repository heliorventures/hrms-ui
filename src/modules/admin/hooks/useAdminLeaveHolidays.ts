import { type FormEvent, useState } from 'react';

import {
  DeleteHolidayCalendarAdminDocument,
  DeleteHolidayDayAdminDocument,
  UpsertHolidayCalendarAdminDocument,
  UpsertHolidayDayAdminDocument,
} from '../../../api/graphql/graphql';
import type { useDialogs } from '../../../contexts/DialogContext';
import { useActionFeedback } from '../../../hooks/useActionFeedback';
import type { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import {
  createCalendarForm,
  createHolidayForm,
  DELETE_HOLIDAY_CALENDAR_DIALOG,
  DELETE_HOLIDAY_DIALOG,
  nullableText,
} from '../leaveSettingsUtils';

import { useAdminLeaveHolidayDays } from './useAdminLeaveHolidayDays';

interface UseAdminLeaveHolidaysArgs {
  client: ReturnType<typeof useGraphClient>;
  confirm: ReturnType<typeof useDialogs>['confirm'];
  currentYear: number;
  refresh: () => Promise<void>;
  setError: (message: string | null) => void;
}

export function useAdminLeaveHolidays({
  client,
  confirm,
  currentYear,
  refresh,
  setError,
}: UseAdminLeaveHolidaysArgs) {
  const notifyAction = useActionFeedback();

  const [calendarModal, setCalendarModal] = useState(false);
  const [holidayModal, setHolidayModal] = useState(false);
  const [calendarForm, setCalendarForm] = useState(createCalendarForm(currentYear));
  const [holidayForm, setHolidayForm] = useState(createHolidayForm());
  const { selectedCalendarId, setSelectedCalendarId, holidayDays, holidayLoading, reloadHolidays } =
    useAdminLeaveHolidayDays({ client, setError });
  const saveCalendar = async (event: FormEvent) => {
    event.preventDefault();
    try {
      setError(null);
      await client.request(UpsertHolidayCalendarAdminDocument, {
        input: {
          id: null,
          name: calendarForm.name.trim(),
          year: Number(calendarForm.year),
          locationId: nullableText(calendarForm.locationId),
        },
      });
      notifyAction('saved');
      setCalendarModal(false);
      setCalendarForm(createCalendarForm(currentYear));
      await refresh();
    } catch (err) {
      setError(graphQlUserMessage(err));
    }
  };

  const deleteCalendar = async (id: string) => {
    const ok = await confirm(DELETE_HOLIDAY_CALENDAR_DIALOG);
    if (!ok) return;
    try {
      setError(null);
      await client.request(DeleteHolidayCalendarAdminDocument, { calendarId: id });
      notifyAction('removed');
      if (selectedCalendarId === id) setSelectedCalendarId(null);
      await refresh();
    } catch (err) {
      setError(graphQlUserMessage(err));
    }
  };

  const saveHoliday = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedCalendarId) return;
    try {
      setError(null);
      await client.request(UpsertHolidayDayAdminDocument, {
        input: {
          calendarId: selectedCalendarId,
          id: null,
          holidayDate: holidayForm.holidayDate,
          name: holidayForm.name.trim(),
          holidayType: nullableText(holidayForm.holidayType),
        },
      });
      notifyAction('saved');
      setHolidayModal(false);
      setHolidayForm(createHolidayForm());
      await reloadHolidays(selectedCalendarId);
    } catch (err) {
      setError(graphQlUserMessage(err));
    }
  };

  const deleteHoliday = async (holidayId: string) => {
    const ok = await confirm(DELETE_HOLIDAY_DIALOG);
    if (!ok) return;
    try {
      setError(null);
      await client.request(DeleteHolidayDayAdminDocument, { holidayId });
      notifyAction('removed');
      if (selectedCalendarId) await reloadHolidays(selectedCalendarId);
    } catch (err) {
      setError(graphQlUserMessage(err));
    }
  };

  return {
    calendarModal,
    setCalendarModal,
    holidayModal,
    setHolidayModal,
    calendarForm,
    setCalendarForm,
    holidayForm,
    setHolidayForm,
    selectedCalendarId,
    setSelectedCalendarId,
    holidayDays,
    holidayLoading,
    saveCalendar,
    deleteCalendar,
    saveHoliday,
    deleteHoliday,
  };
}
