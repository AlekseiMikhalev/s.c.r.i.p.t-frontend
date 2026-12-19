import { ChartNoAxesColumn, Clapperboard, Layers, Mic } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { FeatureList } from '@/shared/ui/FeatureList';

const ITEMS = [
  { id: 'stories', icon: <Clapperboard /> },
  { id: 'speak', icon: <Mic /> },
  { id: 'context', icon: <Layers /> },
  { id: 'progress', icon: <ChartNoAxesColumn /> },
] as const;

/** The four product promises under the Home hero. */
export function Highlights() {
  const { t } = useTranslation('catalog');
  return (
    <FeatureList
      label={t('home.highlights')}
      items={ITEMS.map(({ id, icon }) => ({
        id,
        icon,
        title: t(`home.highlight.${id}.title`),
        body: t(`home.highlight.${id}.body`),
      }))}
    />
  );
}
