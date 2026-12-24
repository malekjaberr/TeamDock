import type { ReactNode } from 'react';
import Icon from './Icon';
import type { IconName } from './Icon';

export default function EmptyState({ title, text, icon = 'folder', action }: {
  title: string;
  text: string;
  icon?: IconName;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-panel border border-dashed border-line-strong px-6 py-12 text-center">
      <Icon name={icon} size={28} className="text-fg-muted" />
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="max-w-md text-fg-muted">{text}</p>
      </div>
      {action}
    </div>
  );
}
