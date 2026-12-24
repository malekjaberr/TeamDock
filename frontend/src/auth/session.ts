export type SessionUser = {
  userId: string;
  email: string;
  displayName: string;
};

export type Session = {
  token: string;
  refreshToken: string;
  expiresAt: number; // of the access token, in milliseconds since epoch
  user: SessionUser;
};

const KEY = 'teamdock.session';
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cached: Session | null = null;

/** Reads storage every time, so all tabs share one session. Returns a stable object while it is unchanged. */
export function getSession(): Session | null {
  const raw = localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      const parsed = raw ? (JSON.parse(raw) as Session) : null;
      // Sessions saved before refresh tokens existed cannot be renewed.
      cached = parsed?.refreshToken ? parsed : null;
    } catch {
      cached = null;
    }
  }
  return cached;
}

export function setSession(session: Session | null) {
  if (session) localStorage.setItem(KEY, JSON.stringify(session));
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}

export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener); // changes made by other tabs
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}
