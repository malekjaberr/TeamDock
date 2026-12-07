export type SessionUser = {
  userId: string;
  email: string;
  displayName: string;
};

export type Session = {
  token: string;
  expiresAt: number; // milliseconds since epoch
  user: SessionUser;
};

const KEY = 'teamdock.session';

export function saveSession(session: Session) {
  localStorage.setItem(KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(KEY);
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as Session;
    if (session.expiresAt <= Date.now()) {
      clearSession();
      return null;
    }
    return session;
  } catch {
    clearSession();
    return null;
  }
}

export function getToken(): string | null {
  return loadSession()?.token ?? null;
}