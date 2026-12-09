import { createContext } from 'react';
import type { SessionUser } from './session';

export type AuthContextValue = {
  user: SessionUser | null;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (displayName: string, email: string, password: string) => Promise<void>;
  signOut: () => void;
  /** Swap the access token of the current session (e.g. after a password change). */
  replaceToken: (token: string, expiresAtUtc: string) => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);