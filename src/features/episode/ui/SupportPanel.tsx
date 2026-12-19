import { Lightbulb, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tabs } from '@/shared/ui/Tabs';
import type { PracticeTurn } from '../api/schemas';
import styles from './SupportPanel.module.css';

type SupportTab = keyof PracticeTurn['support'];

interface SupportPanelProps {
  id: string;
  support: PracticeTurn['support'];
  lang: string;
  onClose: () => void;
}

/** Learning support during practice: a hint, the grammar behind it, and a mini exercise. */
export function SupportPanel({ id, support, lang, onClose }: SupportPanelProps) {
  const { t } = useTranslation('episode');
  const [tab, setTab] = useState<SupportTab>('hint');
  const content = support[tab];

  return (
    <section id={id} className={styles.panel} aria-labelledby={`${id}-title`}>
      <header className={styles.header}>
        <h2 id={`${id}-title`} className={styles.title}>
          {t('practice.support')}
        </h2>
        <button
          type="button"
          className={styles.close}
          aria-label={t('word.close')}
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>
      </header>
      <Tabs
        label={t('practice.support')}
        value={tab}
        onChange={setTab}
        items={[
          { value: 'hint', label: t('practice.supportTabs.hint') },
          { value: 'explain', label: t('practice.supportTabs.explain') },
          { value: 'practice', label: t('practice.supportTabs.practice') },
        ]}
      >
        <h3 className={styles.heading}>
          <span className={styles.bulb} aria-hidden="true">
            <Lightbulb />
          </span>
          {content.title}
        </h3>
        <p className={styles.body}>{content.body}</p>
        {content.examples.length > 0 && (
          <>
            <p className={styles.examplesLabel}>{t('practice.examples')}</p>
            <ul className={styles.examples}>
              {content.examples.map((example) => (
                <li key={example.text}>
                  <strong lang={lang}>{example.text}</strong>{' '}
                  <em className={styles.translation}>({example.translation})</em>
                </li>
              ))}
            </ul>
          </>
        )}
      </Tabs>
    </section>
  );
}
