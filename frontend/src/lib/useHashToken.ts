import { useLocation } from 'react-router-dom';

/** Reads "#token=..." from links sent by email. The fragment never reaches a server or its logs. */
export function useHashToken(): string | null {
  return new URLSearchParams(useLocation().hash.slice(1)).get('token');
}
