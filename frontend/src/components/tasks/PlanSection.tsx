import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bannerMessage } from '../../api/fieldErrors';
import { addPlanStep, deletePlanStep, getPlan, movePlanStep, renamePlanStep, setPlanStepDone } from '../../api/taskParts';
import type { Plan, PlanStep } from '../../api/taskParts';
import Alert from '../ui/Alert';
import Button from '../ui/Button';
import ErrorState from '../ui/ErrorState';
import IconButton from '../ui/IconButton';
import { SkeletonRows } from '../ui/Skeleton';
import RouteTrack from '../roadmap/RouteTrack';
import { toStops } from '../roadmap/stops';
import AddLine from './AddLine';
import PlanMark from './PlanMark';
import { useTaskRefresh } from './useTaskRefresh';
import { t } from '../../lib/i18n';

type Run = (action: () => Promise<Plan>) => Promise<Plan>;

const hasDoneWork = (s: PlanStep): boolean => s.isDone || s.steps.some(hasDoneWork);

function StepRow({ step, siblings, index, depth, taskId, locked, busy, run }: {
  step: PlanStep;
  siblings: PlanStep[];
  index: number;
  depth: number;
  taskId: string;
  locked: boolean;
  busy: boolean;
  run: Run;
}) {
  const [mode, setMode] = useState<'view' | 'rename' | 'add'>('view');
  const [title, setTitle] = useState(step.title);
  const open = step.canComplete || step.canReopen;
  const movable = !hasDoneWork(step);
  const canUp = movable && index > 0 && !hasDoneWork(siblings[index - 1]);
  const canDown = movable && index < siblings.length - 1;

  async function rename() {
    if (!title.trim()) return;
    if (title.trim() !== step.title) await run(() => renamePlanStep(taskId, step.id, title.trim())).catch(() => undefined);
    setMode('view');
  }

  return (
    <li>
      <div className="group flex min-h-10 items-center gap-1 rounded-control pe-1 hover:bg-raised">
        {mode === 'rename' ? (
          <input
            autoFocus dir="auto" aria-label={t('Step title')} maxLength={200} value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={rename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
              if (e.key === 'Escape') { e.preventDefault(); setTitle(step.title); setMode('view'); }
            }}
            className="control min-h-9"
          />
        ) : (
          <button
            type="button"
            disabled={locked || busy || !open}
            aria-pressed={step.isDone}
            title={!step.isDone && !step.canComplete && !locked ? t('Finish the steps before this one first') : undefined}
            onClick={() => run(() => setPlanStepDone(taskId, step.id, !step.isDone)).catch(() => undefined)}
            className="flex min-w-0 flex-1 items-center gap-3 px-2 py-1.5 text-start"
          >
            <PlanMark done={step.isDone} locked={!step.isDone && !step.canComplete} />
            <span dir="auto" className={`min-w-0 break-words ${
              step.isDone ? 'text-fg-muted line-through' : step.canComplete ? 'font-medium' : 'text-fg-muted'
            }`}>
              {step.title}
            </span>
          </button>
        )}
        {!locked && mode !== 'rename' && (
          <span className="flex shrink-0 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
            {!step.isDone && depth < 5 && <IconButton icon="plus" size="sm" label={t('Add a step under {0}', step.title)} onClick={() => setMode('add')} />}
            {canUp && <IconButton icon="up" size="sm" label={t('Move {0} up', step.title)} disabled={busy} onClick={() => run(() => movePlanStep(taskId, step.id, true)).catch(() => undefined)} />}
            {canDown && <IconButton icon="down" size="sm" label={t('Move {0} down', step.title)} disabled={busy} onClick={() => run(() => movePlanStep(taskId, step.id, false)).catch(() => undefined)} />}
            <IconButton icon="edit" size="sm" label={t('Rename {0}', step.title)} onClick={() => { setTitle(step.title); setMode('rename'); }} />
            {movable && <IconButton icon="trash" size="sm" label={t('Delete {0}', step.title)} disabled={busy} onClick={() => run(() => deletePlanStep(taskId, step.id)).catch(() => undefined)} />}
          </span>
        )}
      </div>

      {(step.steps.length > 0 || mode === 'add') && (
        <div className="ms-4.5 border-s border-line ps-2.5">
          {step.steps.length > 0 && (
            <StepList steps={step.steps} depth={depth + 1} taskId={taskId} locked={locked} busy={busy} run={run} />
          )}
          {mode === 'add' && (
            <div className="py-1.5">
              <AddLine
                autoFocus label={t('New step under {0}', step.title)} placeholder={t('Step title')} loading={busy}
                onAdd={(text) => run(() => addPlanStep(taskId, text, step.id))} onCancel={() => setMode('view')}
              />
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function StepList({ steps, ...rest }: { steps: PlanStep[]; depth: number; taskId: string; locked: boolean; busy: boolean; run: Run }) {
  return (
    <ol>
      {steps.map((s, i) => <StepRow key={s.id} step={s} siblings={steps} index={i} {...rest} />)}
    </ol>
  );
}

export default function PlanSection({ taskId, projectId, locked, frozen }: {
  taskId: string;
  projectId: string;
  /** No changes: the project is frozen or the task is done. */
  locked: boolean;
  frozen: boolean;
}) {
  const queryClient = useQueryClient();
  const refresh = useTaskRefresh(projectId);
  const [starting, setStarting] = useState(false);
  const key = ['plan', taskId];

  const { data, isPending, isError, error, refetch } = useQuery({ queryKey: key, queryFn: () => getPlan(taskId) });

  // Every change answers with the whole plan, including what it unlocked.
  const change = useMutation({
    mutationFn: (action: () => Promise<Plan>) => action(),
    onSuccess: (plan) => { queryClient.setQueryData(key, plan); refresh(); },
    onError: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  return (
    <section aria-label={t('Roadmap')} className="flex flex-col gap-3">
      {isPending && <SkeletonRows rows={2} className="h-9" />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {change.error && <Alert>{bannerMessage(change.error)}</Alert>}

      {data && data.total === 0 && !starting && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-fg-muted">
          <p className="max-w-sm text-sm">
            {locked ? t('No roadmap.') : t('Steps that must happen in order. Each one unlocks the next, and the task can only be done when its roadmap is.')}
          </p>
          {!locked && <Button variant="secondary" size="sm" icon="plan" onClick={() => setStarting(true)}>{t('Add a roadmap')}</Button>}
        </div>
      )}
      {data && data.total > 0 && (
        <>
          {data.steps.length > 1 && <RouteTrack label={t('Roadmap')} stops={toStops(data)} />}
          <StepList steps={data.steps} depth={1} taskId={taskId} locked={locked} busy={change.isPending} run={change.mutateAsync} />
        </>
      )}
      {data && !locked && (data.total > 0 || starting) && (
        <AddLine
          autoFocus={starting} label={t('New step')} placeholder={t('Add a step at the end')} loading={change.isPending}
          onAdd={(text) => change.mutateAsync(() => addPlanStep(taskId, text, null))}
        />
      )}
      {!!data?.total && locked && !frozen && <p className="text-sm text-fg-muted">{t('The task is done. Reopen it to change its roadmap.')}</p>}
    </section>
  );
}
