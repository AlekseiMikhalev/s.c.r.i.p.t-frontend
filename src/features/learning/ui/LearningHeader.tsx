import { useTranslation } from 'react-i18next';
import { PageTitle } from '@/shared/ui/PageTitle';

interface LearningHeaderProps {
  /** BCP 47 tag of the language being learned, e.g. `es-ES`. */
  contentLanguage: string;
  title: string;
}

/** "My Spanish" over the screen's title. */
export function LearningHeader({ contentLanguage, title }: LearningHeaderProps) {
  const { t, i18n } = useTranslation('learning');
  const code = contentLanguage.split('-')[0] ?? contentLanguage;
  const language = new Intl.DisplayNames([i18n.language], { type: 'language' }).of(code) ?? code;
  return <PageTitle eyebrow={t('eyebrow', { language })} title={title} />;
}
