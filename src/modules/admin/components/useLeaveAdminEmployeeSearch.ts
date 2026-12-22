import type { GraphQLClient } from 'graphql-request';
import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from 'react';

import employeeReferences from '../../../api/documents/leaveAdminEmployeeReferences.graphql?raw';
import { useAuth } from '../../../contexts/AuthContext';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

export type LeaveEmployeeReference = {
  id: string;
  employeeCode: string;
  fullName: string;
  isActive?: boolean;
};

type SearchOwner = {
  client: GraphQLClient;
  clientSession: ReturnType<typeof useAuth>['clientSession'];
};
type SearchState = { results: LeaveEmployeeReference[]; error: string; loading: boolean };
const emptyState: SearchState = { results: [], error: '', loading: false };

const useEmployeeResults = (
  search: string,
  offset: number,
  currentOwner: SearchOwner,
  generation: MutableRefObject<number>
) => {
  const [state, setState] = useState<SearchState>(emptyState);
  const owner = useRef(currentOwner);
  owner.current = currentOwner;
  const { client, clientSession } = currentOwner;
  useLayoutEffect(() => {
    setState(emptyState);
  }, [client, clientSession]);
  useEffect(() => {
    const term = search.trim();
    if (!term) {
      setState(emptyState);
      return;
    }
    let cancelled = false;
    const request = ++generation.current;
    const isCurrent = () =>
      !cancelled &&
      generation.current === request &&
      owner.current.client === client &&
      owner.current.clientSession === clientSession;
    setState({ results: [], error: '', loading: true });
    const timer = window.setTimeout(() => {
      void client
        .request<{ leaveAdminEmployeeReferences: LeaveEmployeeReference[] }>(employeeReferences, {
          search: term,
          offset,
        })
        .then((data) => {
          if (isCurrent())
            setState({ results: data.leaveAdminEmployeeReferences, error: '', loading: false });
        })
        .catch((failure: unknown) => {
          if (isCurrent())
            setState({ results: [], error: graphQlUserMessage(failure), loading: false });
        });
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [client, clientSession, search, offset, generation]);
  return { ...state, clear: () => setState(emptyState) };
};

export const useLeaveAdminEmployeeSearch = (client: GraphQLClient) => {
  const { clientSession } = useAuth();
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<LeaveEmployeeReference | null>(null);
  const generation = useRef(0);
  const results = useEmployeeResults(search, offset, { client, clientSession }, generation);
  useLayoutEffect(() => {
    generation.current += 1;
    setSearch('');
    setOffset(0);
    setSelected(null);
  }, [client, clientSession]);
  const changeOffset = (value: number) => {
    generation.current += 1;
    results.clear();
    setOffset(value);
  };
  const changeSearch = (value: string) => {
    generation.current += 1;
    results.clear();
    setSearch(value);
    setOffset(0);
  };
  return {
    search,
    offset,
    selected,
    setSelected,
    ...results,
    setOffset: changeOffset,
    setSearch: changeSearch,
  };
};
