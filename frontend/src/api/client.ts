import { getSession, setSession } from '../auth/session';
import type { Session } from '../auth/session';
import { ApiError } from './ApiError';
import type { ProblemDetails } from './ApiError';

const BASE_URL = import.meta.env.VITE_API_URL;
const RENEW_BEFORE_MS = 30_000;

export type LoginResponse = {
  accessToken: string;
  expiresAtUtc: string;
  userId: string;
  email: string;
  displayName: string;
  refreshToken: string;
};

export const toSession = (r: LoginResponse): Session => ({
  token: r.accessToken,
  refreshToken: r.refreshToken,
  expiresAt: new Date(r.expiresAtUtc).getTime(),
  user: { userId: r.userId, email: r.email, displayName: r.displayName },
});

async function send(path: string, init: RequestInit, token?: string): Promise<Response> {
  try {
    return await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: {
        // The browser sets the multipart boundary of FormData itself.
        ...(typeof init.body === 'string' ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new ApiError(0, { title: 'Cannot reach the server. Check your connection.' });
  }
}

async function toError(response: Response): Promise<ApiError> {
  const problem = (await response.json().catch(() => undefined)) as ProblemDetails | undefined;
  return new ApiError(response.status, problem);
}

let renewing: Promise<void> | null = null;

/** Exchanges the refresh token for a new pair: once per tab, and one tab at a time. */
function renew(staleToken: string): Promise<void> {
  const run = async () => {
    const session = getSession();
    // Another tab signed out or already renewed it while we waited.
    if (!session || session.token !== staleToken) return;

    const response = await send('/api/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
    if (response.ok) setSession(toSession(await response.json()));
    else if (response.status === 401 || response.status === 400) setSession(null);
    else throw await toError(response); // a busy server is no reason to sign out
  };

  renewing ??= (navigator.locks ? navigator.locks.request('teamdock-renew', run) : run())
    .finally(() => { renewing = null; });
  return renewing;
}

async function authorized(path: string, init: RequestInit): Promise<Response> {
  let session = getSession();
  if (session && session.expiresAt - Date.now() < RENEW_BEFORE_MS) {
    await renew(session.token);
    session = getSession();
  }

  const response = await send(path, init, session?.token);
  if (response.status !== 401 || !session) return response;

  await renew(session.token);
  const renewed = getSession();
  return renewed ? send(path, init, renewed.token) : response;
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await authorized(path, init);
  if (!response.ok) throw await toError(response);

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** For the sign-in endpoints: sends no token, so a 401 means the answer itself. */
export async function publicRequest<T>(path: string, body: unknown): Promise<T> {
  const response = await send(path, { method: 'POST', body: JSON.stringify(body) });
  if (!response.ok) throw await toError(response);

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function requestBlob(path: string): Promise<Blob> {
  const response = await authorized(path, {});
  if (!response.ok) throw await toError(response);
  return response.blob();
}

export const post = <T>(path: string, body: unknown = {}) =>
  request<T>(path, { method: 'POST', body: JSON.stringify(body) });

export const put = <T>(path: string, body: unknown) =>
  request<T>(path, { method: 'PUT', body: JSON.stringify(body) });

export const patch = <T>(path: string, body: unknown) =>
  request<T>(path, { method: 'PATCH', body: JSON.stringify(body) });

export const del = <T = void>(path: string) => request<T>(path, { method: 'DELETE' });
