import { t } from '../lib/i18n';

export default function Footer() {
  return (
    <footer className="border-t border-line py-6 text-center text-sm text-fg-muted">
      {t('Made by Malek Jaber')}
    </footer>
  );
}
