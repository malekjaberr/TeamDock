import { t } from '../lib/i18n';

export default function Footer() {
  return (
    <footer className="flex items-center justify-center border-t border-line py-4 text-sm text-fg-muted">
      {t('Made by')}
      <a
        href="https://www.malekjaber.dev/" target="_blank" rel="noopener" aria-label="Malek Jaber" title="Malek Jaber"
        className="rounded-control p-2 text-brand hover:text-brand-hover"
      >
        <svg width="28" height="28" viewBox="0 0 1024 1024" aria-hidden="true">
          <rect width="1024" height="1024" rx="256" fill="currentColor" />
          <path
            d="M208 672V384a152 152 0 0 1 304 0v288M512 384a152 152 0 0 1 304 0v288a160 160 0 0 1-160 160h-64"
            fill="none" stroke="#fff" strokeWidth="112" strokeLinecap="round"
          />
        </svg>
      </a>
    </footer>
  );
}
