import { useTranslation } from 'react-i18next';
import {
  DEFAULT_LOCALE,
  isLocale,
  LOCALE_NATIVE_NAMES,
  persistLocale,
  SUPPORTED_LOCALES,
} from './locales';

interface LocaleSwitcherProps {
  className?: string;
}

/** Native select for the UI language; the choice is remembered on this device. */
export function LocaleSwitcher({ className }: LocaleSwitcherProps) {
  const { t, i18n } = useTranslation();
  const current = isLocale(i18n.resolvedLanguage) ? i18n.resolvedLanguage : DEFAULT_LOCALE;

  return (
    <select
      className={className}
      aria-label={t('locale.label')}
      value={current}
      onChange={(event) => {
        const next = event.target.value;
        if (!isLocale(next)) return;
        persistLocale(next);
        void i18n.changeLanguage(next);
      }}
    >
      {SUPPORTED_LOCALES.map((locale) => (
        <option key={locale} value={locale} lang={locale}>
          {LOCALE_NATIVE_NAMES[locale]}
        </option>
      ))}
    </select>
  );
}
