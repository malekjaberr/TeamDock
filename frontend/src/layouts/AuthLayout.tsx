import { Link, Outlet } from 'react-router-dom';
import Footer from '../components/Footer';
import HeroDemo from '../components/landing/HeroDemo';
import Logo from '../components/Logo';
import Preferences from '../components/Preferences';
import { t } from '../lib/i18n';

export default function AuthLayout() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(26rem,1fr)_minmax(0,1.5fr)]">
      <div className="flex flex-col px-6 pt-5 sm:px-10">
        <header className="flex items-center justify-between">
          <Link to="/" aria-label={t('TeamDock home')}><Logo arriving /></Link>
          <Preferences />
        </header>
        <main className="m-auto flex w-full max-w-sm flex-col gap-6 py-10"><Outlet /></main>
        <Footer />
      </div>
      <aside className="hidden flex-col justify-center gap-8 border-s border-line bg-raised/50 p-12 xl:p-16 lg:flex">
        <h2 className="max-w-xl font-display text-3xl leading-tight font-semibold text-balance">
          {t('One step opens the next.')}
        </h2>
        <HeroDemo />
      </aside>
    </div>
  );
}
