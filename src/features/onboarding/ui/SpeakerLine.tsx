import { AudioLines } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PlayLine } from '@/shared/media/PlayLine';
import styles from './SpeakerLine.module.css';

interface SpeakerLineProps {
  speaker: { name: string; portraitUrl: string };
  text: string;
  lang: string;
  audioUrl: string | null;
}

/** A character's portrait with what they say in a speech bubble, playable aloud. */
export function SpeakerLine({ speaker, text, lang, audioUrl }: SpeakerLineProps) {
  const { t } = useTranslation('onboarding');
  return (
    <figure className={styles.line}>
      <img className={styles.portrait} src={speaker.portraitUrl} alt={speaker.name} />
      <figcaption className={styles.bubble}>
        <AudioLines className={styles.wave} aria-hidden="true" />
        <q className={styles.text} lang={lang}>
          {text}
        </q>
        <PlayLine
          className={styles.play}
          text={text}
          lang={lang}
          audioUrl={audioUrl}
          label={t('voice.play', { name: speaker.name })}
        />
      </figcaption>
    </figure>
  );
}
