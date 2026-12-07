import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { login, register } from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';
import { AuthContext } from './AuthContext';
import { clearSession, loadSession, saveSession } from './session';
import type { Session } from './session';
import { queryClient } from '../lib/queryClient';

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => loadSession());

 const signOut = useCallback(() => {
  clearSession();
  queryClient.clear();   // do not leak the previous user's data to the next one
  setSession(null);
}, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const response = await login(email, password);
    const next: Session = {
      token: response.accessToken,
      expiresAt: new Date(response.expiresAtUtc).getTime(),
      user: {
        userId: response.userId,
        email: response.email,
        displayName: response.displayName,
      },
    };
    saveSession(next);
    setSession(next);
  }, []);

  const signUp = useCallback(
    async (displayName: string, email: string, password: string) => {
      await register(displayName, email, password);
      await signIn(email, password);
    },
    [signIn],
  );

  // The API rejected our token: end the session.
  useEffect(() => {
    setUnauthorizedHandler(signOut);
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  // Sign out automatically when the token expires.
  useEffect(() => {
    if (!session) return;
    const remaining = Math.max(session.expiresAt - Date.now(), 0);
    const timer = setTimeout(signOut, remaining);
    return () => clearTimeout(timer);
  }, [session, signOut]);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: session !== null,
      signIn,
      signUp,
      signOut,
    }),
    [session, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}