import { useCallback, useEffect, useState } from 'react';

interface ExportState {
  exporting: boolean;
  error: string | null;
}
export const usePayrollExportStatus = (enabled: boolean, ownerKey: string) => {
  const [monthlyStatus, setMonthlyStatus] = useState<Record<string, ExportState>>({});
  const [fyStatus, setFyStatus] = useState<Record<string, ExportState>>({});
  useEffect(() => {
    setMonthlyStatus({});
    setFyStatus({});
  }, [enabled, ownerKey]);
  const updateMonthlyStatus = useCallback(
    (key: string, exporting: boolean, error: string | null) => {
      setMonthlyStatus((current) => ({ ...current, [key]: { exporting, error } }));
    },
    []
  );
  const updateFyStatus = useCallback((key: string, exporting: boolean, error: string | null) => {
    setFyStatus((current) => ({ ...current, [key]: { exporting, error } }));
  }, []);
  return { monthlyStatus, fyStatus, updateMonthlyStatus, updateFyStatus };
};
