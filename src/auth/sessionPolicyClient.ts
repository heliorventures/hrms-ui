import { getAppConfig } from '../config';

import { AuthError, type AuthErrorPayload } from './authClient';
import { getClientAccessToken } from './tokenStore';

export interface SessionPolicyValues {
  version: number;
  absoluteTtlSeconds: number;
  idleTtlSeconds: number | null;
  accessTtlSeconds: number;
}
export interface SessionPolicyRevision {
  id: string;
  version: number;
  actorUserId: string;
  requestId: string;
  reason: string;
  beforePolicy: SessionPolicyValues;
  afterPolicy: SessionPolicyValues;
  createdAt: string;
}
export interface SessionPolicyView extends SessionPolicyValues {
  source: 'DEFAULT' | 'TENANT';
  revisions: SessionPolicyRevision[];
  acceptedRevision?: SessionPolicyRevision;
}
export interface SessionPolicyUpdate {
  expectedVersion: number;
  requestId: string;
  reason: string;
  absoluteTtlSeconds: number;
  idleTtlSeconds: number | null;
  accessTtlSeconds: number;
}

async function requestPolicy(
  method: 'GET' | 'PUT',
  body?: SessionPolicyUpdate
): Promise<SessionPolicyView> {
  const token = getClientAccessToken();
  if (!token) throw new AuthError(401, 'UNAUTHENTICATED', 'Sign in again.');
  const response = await fetch(`${getAppConfig().authUrl}/auth/client/session-policy`, {
    method,
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload: unknown = await response.json();
  if (!response.ok) {
    const { error } = payload as AuthErrorPayload;
    throw new AuthError(response.status, error.code, error.message);
  }
  return payload as SessionPolicyView;
}

export const readSessionPolicy = () => requestPolicy('GET');
export const updateSessionPolicy = (input: SessionPolicyUpdate) => requestPolicy('PUT', input);
