import type { GraphQLClient } from 'graphql-request';

import {
  EnrollLeaveAccrualBaselineDocument,
  LeaveAccrualPreviewDocument,
  ReconcileLeaveAccrualDocument,
} from '../../../api/graphql/graphql';

import type { Preview } from './leaveAccrualReviewTypes';
import { useLeaveAccrualRequest } from './useLeaveAccrualRequest';
import { useLeaveAccrualSelection } from './useLeaveAccrualSelection';

export const useLeaveAccrualReview = (client: GraphQLClient) => {
  const selection = useLeaveAccrualSelection();
  const {
    employeeId,
    leaveTypeId,
    year,
    through,
    priorCarry,
    reason,
    acknowledged,
    preview,
    matchesSelection,
    setPreview,
    setAcknowledged,
    setReason,
    setThrough,
    setPriorCarry,
  } = selection;
  const request = useLeaveAccrualRequest(client, setPreview, setAcknowledged);
  const load = async () => {
    setPreview(null);
    setAcknowledged(false);
    await request.run(async () => {
      const result = await client.request(LeaveAccrualPreviewDocument, {
        employeeId,
        leaveTypeId,
        year: Number(year),
      });
      const value = result.leaveAccrualPreview as Preview;
      if (
        value.employeeId !== employeeId ||
        value.leaveTypeId !== leaveTypeId ||
        value.year !== Number(year)
      )
        throw new Error('Preview does not match the selected employee, leave type and year.');
      return value;
    }, setPreview);
  };
  const enroll = async () => {
    if (!preview) return;
    if (
      !matchesSelection ||
      !reason.trim() ||
      !acknowledged ||
      !priorCarry.trim() ||
      request.saving
    )
      return;
    await request.run(
      () =>
        client.request(EnrollLeaveAccrualBaselineDocument, {
          employeeId: preview.employeeId,
          leaveTypeId: preview.leaveTypeId,
          year: preview.year,
          through: through || null,
          priorCarry,
          reason: reason.trim(),
          reviewed: preview,
        }),
      () => {
        setPreview(null);
        setReason('');
        setThrough('');
        setPriorCarry('');
        setAcknowledged(false);
        request.setMessage(
          'Opening baseline recorded. Run accrual to process remaining eligible periods.'
        );
      },
      true
    );
  };
  const reconcile = async () => {
    if (!preview) return;
    if (!matchesSelection || !reason.trim() || !acknowledged || request.saving) return;
    await request.run(
      () =>
        client.request(ReconcileLeaveAccrualDocument, {
          employeeId: preview.employeeId,
          leaveTypeId: preview.leaveTypeId,
          year: preview.year,
          reason: reason.trim(),
          reviewed: preview,
        }),
      (result) => {
        request.setMessage(
          `Reviewed accrual correction recorded: ${result.reconcileLeaveAccrual} days.`
        );
        setPreview(null);
        setReason('');
        setAcknowledged(false);
      },
      true
    );
  };
  return { ...selection, load, enroll, reconcile, ...request };
};

export type LeaveAccrualReviewModel = ReturnType<typeof useLeaveAccrualReview>;
