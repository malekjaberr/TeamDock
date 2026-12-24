import { passwordRules } from '../../lib/passwordRules';
import Icon from './Icon';
import { t } from '../../lib/i18n';

export default function PasswordRules({ password }: { password: string }) {
  return (
    <ul className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2" aria-label={t('Password requirements')}>
      {passwordRules.map((r) => {
        const ok = r.test(password);
        return (
          <li key={r.label} className={`flex items-center gap-2 ${ok ? 'text-ok-text' : 'text-fg-muted'}`}>
            {ok
              ? <Icon name="check" size={14} />
              : <span aria-hidden="true" className="mx-1 size-1.5 rounded-full bg-line-strong" />}
            {r.label}
            {ok && <span className="sr-only">{t('(met)')}</span>}
          </li>
        );
      })}
    </ul>
  );
}
