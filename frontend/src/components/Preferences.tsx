import { isArabic, setLang, t } from '../lib/i18n';
import { setTheme, useTheme } from '../lib/theme';
import IconButton from './ui/IconButton';

/** Language and theme, for pages without the app menu. */
export default function Preferences() {
  const theme = useTheme();
  return (
    <div className="flex items-center sm:gap-1">
      <button
        type="button"
        lang={isArabic ? 'en' : 'ar'}
        onClick={() => setLang(isArabic ? 'en' : 'ar')}
        className="min-h-10 rounded-control px-2 font-medium sm:px-3 text-fg-muted transition-colors hover:bg-raised hover:text-fg"
      >
        {isArabic ? 'English' : 'العربية'}
      </button>
      <IconButton
        icon={theme === 'dark' ? 'sun' : 'moon'}
        label={theme === 'dark' ? t('Light theme') : t('Dark theme')}
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      />
    </div>
  );
}
