import { useQuery } from '@tanstack/react-query';
import { getProjectSummary } from '../../api/projects';
import Card from '../ui/Card';
import ErrorState from '../ui/ErrorState';
import Skeleton from '../ui/Skeleton';

type Tone = 'neutral' | 'accent' | 'brand';

const toneClass: Record<Tone, string> = {
  neutral: 'text-fg',
  accent: 'text-accent-500',
  brand: 'text-brand-400',
};

function Stat({ label, value, tone = 'neutral', hint }: {
  label: string;
  value: number;
  tone?: Tone;
  hint?: string;
}) {
  // A zero is calm; a non-zero warning number is highlighted.
  const active = value > 0 && tone !== 'neutral';
  return (
    <div
      className={`flex flex-col gap-1 rounded-xl border p-4 ${
        active ? 'border-ink-700 bg-ink-800' : 'border-ink-700 bg-ink-950'
      }`}
    >
      <span className={`font-display text-3xl font-bold ${active ? toneClass[tone] : 'text-fg'}`}>
        {value}
      </span>
      <span className="text-sm text-fg-muted">{label}</span>
      {hint && <span className="text-xs text-fg-muted">{hint}</span>}
    </div>
  );
}

export default function ProjectSummaryCard({ projectId }: { projectId: string }) {
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['project-summary', projectId],
    queryFn: () => getProjectSummary(projectId),
  });

  if (isPending) return <Skeleton className="h-52" />;

  if (isError) {
    return (
      <ErrorState
        title="Could not load the summary"
        message={error instanceof Error ? error.message : 'Try again.'}
        onRetry={() => refetch()}
      />
    );
  }

  if (data.totalTasks === 0) {
    return (
      <Card className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-bold">Progress</h2>
        <p className="text-fg-muted">
          No tasks yet. Create the first task and your progress will show up here.
        </p>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-xl font-bold">Progress</h2>
        <p className="text-fg-muted">
          <span className="font-display text-3xl font-bold text-fg">{data.completionPercent}%</span>{' '}
          complete · {data.done} of {data.totalTasks} tasks done
        </p>
      </div>

      <div
        role="progressbar"
        aria-label="Project completion"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={data.completionPercent}
        className="h-3 overflow-hidden rounded-full bg-ink-800"
      >
        <div
          className="h-full rounded-full bg-brand-500 transition-[width] duration-500"
          style={{ width: `${data.completionPercent}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="To do" value={data.todo} />
        <Stat label="In progress" value={data.inProgress} tone="accent" />
        <Stat label="Done" value={data.done} />
        <Stat label="Overdue" value={data.overdue} tone="brand" />
        <Stat label="Due in 7 days" value={data.dueSoon} tone="accent" />
        <Stat label="Unassigned" value={data.unassignedOpen} tone="accent" hint="open tasks" />
      </div>
    </Card>
  );
}