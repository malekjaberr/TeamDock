import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import HeroDemo from '../components/landing/HeroDemo';
import { BoardSample, CommentsSample, HistorySample } from '../components/landing/Samples';
import { buttonClass } from '../components/ui/buttonStyles';
import Icon from '../components/ui/Icon';
import type { IconName } from '../components/ui/Icon';
import { t } from '../lib/i18n';

const more: { icon: IconName; title: string; text: string }[] = [
  { icon: 'calendar', title: t('Calendar'), text: t('Task due dates and project deadlines from every workspace, by month or week.') },
  { icon: 'folder', title: t('Files'), text: t('Folders inside each project, open only to the members of its workspace.') },
  { icon: 'bell', title: t('Notifications'), text: t('In the app or by email. You choose which ones reach you.') },
  { icon: 'mail', title: t('Invitations'), text: t('People join when they accept, and ownership can be handed over.') },
];

function Feature({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-6 border-t border-line pt-10 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-14">
      <div>
        <h2 className="font-display text-2xl leading-tight font-semibold text-balance">{title}</h2>
        <p className="pt-3 text-fg-muted">{text}</p>
      </div>
      {children}
    </section>
  );
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  return (
    <div className="flex flex-col gap-16 pt-10 pb-20 md:gap-20 md:pt-16">
      <section className="flex min-w-0 flex-col gap-12">
        <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
          <h1 className="font-display text-4xl leading-[1.15] font-semibold text-balance sm:text-5xl lg:text-6xl">
            {t('Give every task a route, and your team always knows the next step.')}
          </h1>
          <div className="flex flex-col items-start gap-5">
            <p className="text-lg text-fg-muted">
              {t('TeamDock keeps workspaces, projects, tasks and conversations together. Steps open one at a time, in the order you set.')}
            </p>
            <div className="flex flex-wrap gap-3">
              {isAuthenticated
                ? <Link to="/app" className={buttonClass()}>{t('Open app')}</Link>
                : (
                  <>
                    <Link to="/register" className={buttonClass()}>{t('Create an account')}</Link>
                    <Link to="/login" className={buttonClass('secondary')}>{t('Sign in')}</Link>
                  </>
                )}
            </div>
          </div>
        </div>
        <HeroDemo />
      </section>

      <Feature title={t('A board that shows how far each task has come')} text={t('Drag tasks between columns. Labels, due dates and roadmap progress are visible without opening anything.')}>
        <BoardSample />
      </Feature>
      <Feature title={t('Talk where the work is')} text={t('Comments live on the task. Mention a teammate and they hear about it right away.')}>
        <CommentsSample />
      </Feature>
      <Feature title={t('Know who changed what')} text={t('Owners see every change with the value before and after, so nothing gets lost.')}>
        <HistorySample />
      </Feature>

      <dl className="grid gap-x-10 gap-y-8 border-t border-line pt-10 sm:grid-cols-2 lg:grid-cols-4">
        {more.map((m) => (
          <div key={m.title}>
            <Icon name={m.icon} size={22} className="mb-3" />
            <dt className="font-semibold">{m.title}</dt>
            <dd className="text-fg-muted">{m.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
