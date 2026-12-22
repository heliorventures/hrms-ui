import { useState } from 'react';

import type { Preview } from './leaveAccrualReviewTypes';

export const useLeaveAccrualSelection = () => {
  const [employeeId, setEmployeeId] = useState('');
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [through, setThrough] = useState('');
  const [priorCarry, setPriorCarry] = useState('');
  const [reason, setReason] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const matchesSelection =
    preview !== null &&
    preview.employeeId === employeeId &&
    preview.leaveTypeId === leaveTypeId &&
    preview.year === Number(year);
  return {
    employeeId,
    setEmployeeId,
    leaveTypeId,
    setLeaveTypeId,
    year,
    setYear,
    through,
    setThrough,
    priorCarry,
    setPriorCarry,
    reason,
    setReason,
    acknowledged,
    setAcknowledged,
    preview,
    setPreview,
    matchesSelection,
  };
};
