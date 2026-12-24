import Icon from '../ui/Icon';

/** Done, open, or locked until earlier steps are finished. */
export default function PlanMark({ done, locked }: { done: boolean; locked: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
        done ? 'border-ok-text bg-ok-text text-canvas'
          : locked ? 'border-transparent text-fg-muted'
            : 'border-info-text'
      }`}
    >
      {done && <Icon name="check" size={14} />}
      {locked && <Icon name="lock" size={14} />}
    </span>
  );
}
