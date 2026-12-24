import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';

export type FromState = { from?: string } | null;

export function RequireAuth() {
  const { isAuthenticated } = useAuth();
  const { pathname, search, hash } = useLocation();

  if (!isAuthenticated) {
    // The hash matters: invitation links carry their token there.
    return <Navigate to="/login" replace state={{ from: pathname + search + hash }} />;
  }
  return <Outlet />;
}

export function GuestOnly() {
  const { isAuthenticated } = useAuth();
  const from = (useLocation().state as FromState)?.from;
  return isAuthenticated ? <Navigate to={from ?? '/app'} replace /> : <Outlet />;
}
