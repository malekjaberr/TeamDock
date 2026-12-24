import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { login, logout, register, toSession } from '../api/auth';
import { queryClient } from '../lib/queryClient';
import { AuthContext } from './AuthContext';
import { getSession, setSession, subscribeSession } from './session';

export default function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(subscribeSession, getSession);
  const userId = session?.user.userId;

  // Do not leak one user's data to the next one, whichever tab or request ended the session.
  useEffect(() => () => queryClient.clear(), [userId]);

  const signIn = useCallback(async (email: string, password: string) => {
    setSession(toSession(await login(email, password)));
  }, []);

  const signUp = useCallback(
    async (displayName: string, email: string, password: string) => {
      await register(displayName, email, password);
      await signIn(email, password);
    },
    [signIn],
  );

  const signOut = useCallback(() => {
    const refreshToken = getSession()?.refreshToken;
    setSession(null);
    // Ends the session on the server too. Offline it simply expires there.
    if (refreshToken) logout(refreshToken).catch(() => undefined);
  }, []);

  const value = useMemo(
    () => ({ user: session?.user ?? null, isAuthenticated: session !== null, signIn, signUp, signOut }),
    [session, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
