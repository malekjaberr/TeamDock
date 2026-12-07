import { useEffect, useState } from 'react';
import { checkHealth } from '../api/health';
import type { HealthState } from '../api/health';

const styles: Record<HealthState, { dot: string; label: string }> = {
  checking: { dot: 'bg-accent-500 animate-pulse', label: 'Checking API...' },
  online: { dot: 'bg-emerald-500', label: 'API online' },
  offline: { dot: 'bg-brand-500', label: 'API offline' },
};

export default function ApiStatus() {
  const [state, setState] = useState<HealthState>('checking');

  useEffect(() => {
    let active = true;
    checkHealth().then((result) => {
      if (active) setState(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const { dot, label } = styles[state];

  return (
    <span className="inline-flex items-center gap-2 text-sm text-fg-muted" role="status">
      <span aria-hidden="true" className={`size-2.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}