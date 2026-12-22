import type { GraphQLClient } from 'graphql-request';
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';

import { useAuth } from '../../../contexts/AuthContext';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

import type { Preview } from './leaveAccrualReviewTypes';

export const useLeaveAccrualRequest = (
  client: GraphQLClient,
  setPreview: Dispatch<SetStateAction<Preview | null>>,
  setAcknowledged: Dispatch<SetStateAction<boolean>>
) => {
  const { clientSession } = useAuth();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const generation = useRef(0);
  const savingRequest = useRef<number | null>(null);
  const owner = useRef({ client, clientSession });
  owner.current = { client, clientSession };
  const invalidateSelection = useCallback(() => {
    generation.current += 1;
    setPreview(null);
    setAcknowledged(false);
    setBusy(false);
    setError('');
    setMessage('');
  }, [setPreview, setAcknowledged]);
  useLayoutEffect(() => {
    invalidateSelection();
    savingRequest.current = null;
    setSaving(false);
    return () => {
      generation.current += 1;
      savingRequest.current = null;
    };
  }, [client, clientSession, invalidateSelection]);
  const run = async <T>(
    operation: () => Promise<T>,
    onSuccess: (value: T) => void,
    save = false
  ) => {
    const requestId = ++generation.current;
    const requestClient = client;
    const requestSession = clientSession;
    const isCurrent = () =>
      generation.current === requestId &&
      owner.current.client === requestClient &&
      owner.current.clientSession === requestSession;
    setBusy(true);
    if (save) {
      savingRequest.current = requestId;
      setSaving(true);
    }
    setError('');
    setMessage('');
    try {
      const result = await operation();
      if (isCurrent()) onSuccess(result);
    } catch (err) {
      if (isCurrent()) {
        setError(graphQlUserMessage(err));
        setPreview(null);
      }
    } finally {
      if (isCurrent()) {
        setBusy(false);
      }
      if (
        save &&
        savingRequest.current === requestId &&
        owner.current.client === requestClient &&
        owner.current.clientSession === requestSession
      ) {
        savingRequest.current = null;
        setSaving(false);
      }
    }
  };
  return { error, message, busy, saving, setMessage, invalidateSelection, run };
};
