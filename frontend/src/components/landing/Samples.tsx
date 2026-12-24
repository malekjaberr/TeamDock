import type { LabelColor } from '../../api/labels';
import { rich, t } from '../../lib/i18n';
import StepBar from '../roadmap/StepBar';
import Avatar from '../ui/Avatar';
import LabelChip from '../ui/LabelChip';

const columns: { name: string; dot: string; cards: { title: string; label: string; color: LabelColor; who: string; steps?: [number, number] }[] }[] = [
  { name: t('To do'), dot: 'bg-line-strong', cards: [
    { title: t('Write the welcome email'), label: t('Content'), color: 'Purple', who: t('Sara') },
    { title: t('Collect client photos'), label: t('Waiting'), color: 'Amber', who: t('Omar') },
  ] },
  { name: t('In progress'), dot: 'bg-info-text', cards: [
    { title: t('Launch the client portal'), label: t('Release'), color: 'Blue', who: t('Lina'), steps: [3, 5] },
  ] },
  { name: t('Done'), dot: 'bg-ok-text', cards: [
    { title: t('Choose the colors'), label: t('Design'), color: 'Teal', who: t('Sara'), steps: [4, 4] },
  ] },
];

export function BoardSample() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {columns.map((c) => (
        <div key={c.name} className="flex flex-col gap-2 rounded-panel bg-raised/60 p-2.5">
          <p className="flex items-center gap-2 px-1 text-sm font-medium">
            <span className={`size-2 rounded-full ${c.dot}`} />{c.name}
          </p>
          {c.cards.map((card) => (
            <div key={card.title} className="flex flex-col gap-2 rounded-control border border-line bg-panel p-3">
              <span><LabelChip label={{ name: card.label, color: card.color }} /></span>
              <p className="text-sm font-medium">{card.title}</p>
              {card.steps && <StepBar done={card.steps[0]} total={card.steps[1]} />}
              <Avatar name={card.who} size={24} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function CommentsSample() {
  const mention = <span className="rounded bg-info-text/15 px-1 font-medium text-info-text">@{t('Omar')}</span>;
  return (
    <div className="flex flex-col gap-5 rounded-panel border border-line bg-panel p-5">
      <div className="flex gap-3">
        <Avatar name={t('Lina')} size={36} />
        <div>
          <p className="font-medium">{t('Lina')}</p>
          <p>{rich('{0} the client asked for a darker button. Can you update it today?', mention)}</p>
        </div>
      </div>
      <div className="flex gap-3">
        <Avatar name={t('Omar')} size={36} />
        <div>
          <p className="font-medium">{t('Omar')}</p>
          <p>{t('Updated. The new version is in the Design folder.')}</p>
        </div>
      </div>
      <p className="border-t border-line pt-4 text-sm text-fg-muted">{t('Omar was notified in the app and by email.')}</p>
    </div>
  );
}

export function HistorySample() {
  const rows = [
    { who: t('Sara'), field: t('Status'), before: t('To do'), after: t('In progress') },
    { who: t('Lina'), field: t('Due date'), before: t('March 3'), after: t('March 10') },
    { who: t('Omar'), field: t('Assignee'), before: t('Sara'), after: t('Omar') },
  ];
  return (
    <ul className="divide-y divide-line rounded-panel border border-line bg-panel">
      {rows.map((r) => (
        <li key={r.field} className="flex items-center gap-3 px-5 py-3.5">
          <Avatar name={r.who} />
          <span className="w-28 font-medium">{r.field}</span>
          <span className="flex-1"><del className="text-fg-muted">{r.before}</del> <ins className="no-underline">{r.after}</ins></span>
        </li>
      ))}
    </ul>
  );
}

