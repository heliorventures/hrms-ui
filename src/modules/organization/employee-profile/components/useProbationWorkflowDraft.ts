import { useLayoutEffect, useState } from 'react';

export const useProbationWorkflowDraft = (owner: unknown) => {
  const [assessment, setAssessment] = useState('');
  const [recommendation, setRecommendation] = useState('CONFIRM');
  const [outcome, setOutcome] = useState('CONFIRM');
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  useLayoutEffect(() => {
    setAssessment('');
    setRecommendation('CONFIRM');
    setOutcome('CONFIRM');
    setDate('');
    setReason('');
  }, [owner]);
  return {
    assessment,
    setAssessment,
    recommendation,
    setRecommendation,
    outcome,
    setOutcome,
    date,
    setDate,
    reason,
    setReason,
  };
};
