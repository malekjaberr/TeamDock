import { useAuth } from '../auth/useAuth';

export default function AppHomePage() {
  const { user } = useAuth();
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-display text-3xl font-bold">Welcome, {user?.displayName}</h1>
      <p className="text-fg-muted">Your workspaces will appear here.</p>
    </div>
  );
}