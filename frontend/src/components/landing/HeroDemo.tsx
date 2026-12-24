import { useState } from 'react';
import { t } from '../../lib/i18n';
import RouteTrack from '../roadmap/RouteTrack';
import Avatar from '../ui/Avatar';
import Button from '../ui/Button';

const steps = [
  { title: t('Agree on the scope'), who: t('Lina'), say: t('Scope is final. Three screens, nothing more.') },
  { title: t('Design the screens'), who: t('Omar'), say: t('All three are ready. Sara, please check the colors.') },
  { title: t('Build'), who: t('Sara'), say: t('Done, and it is fast on old phones too.') },
  { title: t('Test with five clients'), who: t('Lina'), say: t('Four loved it. One found a typo, now fixed.') },
  { title: t('Publish'), who: t('Omar'), say: t('We are live. Good work, everyone.') },
];

/** The product's main idea, playable without an account. */
export default function HeroDemo() {
  const [at, setAt] = useState(1);
  const finished = at === steps.length;
  const thread = steps.slice(Math.max(0, at - 2), at);

  return (
    <div className="min-w-0 rounded-panel border border-line bg-panel">
      <div className="flex flex-col gap-4 border-b border-line p-5 sm:p-7">
        <h2 className="font-semibold">{t('Launch the client portal')}</h2>
        <RouteTrack label={t('Launch the client portal')} stops={steps.map((s, i) => ({ id: s.title, title: s.title, done: i < at }))} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[1fr_1.4fr]">
        <div className="flex flex-col items-start justify-between gap-4 border-b border-line p-5 sm:p-7 md:border-e md:border-b-0">
          <div aria-live="polite">
            <p className="text-fg-muted">{finished ? t('The whole route is done.') : t('The next step is open:')}</p>
            <p className="font-display text-xl font-semibold">{finished ? t('Arrived') : steps[at].title}</p>
          </div>
          {finished
            ? <Button variant="secondary" onClick={() => setAt(0)}>{t('Start again')}</Button>
            : <Button icon="check" onClick={() => setAt(at + 1)}>{t('Finish this step')}</Button>}
        </div>
        <ul className="flex min-h-40 flex-col justify-end gap-4 p-5 sm:p-7">
          {thread.length === 0 && <li className="m-auto text-fg-muted">{t('The conversation starts with the first step.')}</li>}
          {thread.map((s) => (
            <li key={s.title} className="flex gap-3">
              <Avatar name={s.who} />
              <div>
                <p className="font-medium">{s.who}</p>
                <p className="text-fg-muted">{s.say}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
