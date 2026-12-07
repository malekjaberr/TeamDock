import { ApiError } from './ApiError';
import type { ProblemDetails } from './ApiError';
import { getToken } from '../auth/session';

const BASE_URL = import.meta.env.VITE_API_URL;

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  let response: Response;

  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(0, { title: 'Cannot reach the server. Check your connection.' });
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const body = text ? JSON.parse(text) : undefined;

  if (!response.ok) {
    // A 401 while holding a token means it expired or was rejected: sign out.
    if (response.status === 401 && token) {
      onUnauthorized?.();
    }
    throw new ApiError(response.status, body as ProblemDetails);
  }

  return body as T;
}