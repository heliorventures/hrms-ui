import { useCallback, useEffect, useState } from 'react';

import {
  HolidaysInCalendarDocument,
  type HolidaysInCalendarQuery,
} from '../../../api/graphql/graphql';
import type { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import { HOLIDAY_LIMIT } from '../leaveSettingsUtils';

export function useAdminLeaveHolidayDays({
  client,
  setError,
}: {
  client: ReturnType<typeof useGraphClient>;
  setError: (message: string | null) => void;
}) {
  const [selectedCalendarId, setSelectedCalendarId] = useState<string | null>(null);
  const [holidayDays, setHolidayDays] = useState<HolidaysInCalendarQuery['holidaysInCalendar']>([]);
  const [holidayLoading, setHolidayLoading] = useState(false);

  const reloadHolidays = useCallback(
    async (calendarId: string) => {
      const result = await client.request<HolidaysInCalendarQuery>(HolidaysInCalendarDocument, {
        calendarId,
        limit: HOLIDAY_LIMIT,
      });
      setHolidayDays(result.holidaysInCalendar);
    },
    [client]
  );

  useEffect(() => {
    if (!selectedCalendarId) {
      setHolidayDays([]);
      return;
    }
    const request = { cancelled: false };
    void (async () => {
      try {
        setHolidayLoading(true);
        const result = await client.request<HolidaysInCalendarQuery>(HolidaysInCalendarDocument, {
          calendarId: selectedCalendarId,
          limit: HOLIDAY_LIMIT,
        });
        if (!request.cancelled) {
          setError(null);
          setHolidayDays(result.holidaysInCalendar);
        }
      } catch (err) {
        if (!request.cancelled) {
          setHolidayDays([]);
          setError(graphQlUserMessage(err));
        }
      } finally {
        if (!request.cancelled) setHolidayLoading(false);
      }
    })();
    return () => {
      request.cancelled = true;
    };
  }, [client, selectedCalendarId, setError]);

  return { selectedCalendarId, setSelectedCalendarId, holidayDays, holidayLoading, reloadHolidays };
}
