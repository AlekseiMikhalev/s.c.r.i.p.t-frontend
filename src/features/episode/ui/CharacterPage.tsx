import { useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CircleCheck,
  Compass,
  HeartHandshake,
  MessagesSquare,
  Target,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { formatLevelRange } from '@/shared/lib/format';
import { paths } from '@/shared/lib/paths';
import { Backdrop } from '@/shared/ui/Backdrop';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { FeatureList } from '@/shared/ui/FeatureList';
import { castQueryOptions, episodeQueryOptions, useChooseCharacter } from '../api/queries';
import { BackLink } from './BackLink';
import styles from './CharacterPage.module.css';

const PROMISE_ICONS = [
  <Compass key="0" />,
  <HeartHandshake key="1" />,
  <Target key="2" />,
  <MessagesSquare key="3" />,
];

/** Step before the briefing: whose eyes the learner sees the series through. */
export function CharacterPage() {
  const { t } = useTranslation('episode');
  const { showId = '', episodeId = '' } = useParams();
  const navigate = useNavigate();
  const { data: cast } = useSuspenseQuery(castQueryOptions(showId));
  const { data: episode } = useSuspenseQuery(episodeQueryOptions(showId, episodeId));
  const choose = useChooseCharacter(showId);
  const [selectedId, setSelectedId] = useState(
    cast.selectedCharacterId ?? cast.characters[0]?.id ?? '',
  );
  const selected = cast.characters.find((character) => character.id === selectedId);

  return (
    <div className={styles.page}>
      <Backdrop src={episode.show.heroImageUrl} />
      <BackLink to={paths.show(showId)}>{t('back', { show: episode.show.title })}</BackLink>
      <header className={styles.intro}>
        <h1 className={styles.title}>{t('character.title')}</h1>
        <p className={styles.lead}>{t('character.lead')}</p>
      </header>

      <form
        className={styles.layout}
        onSubmit={(event) => {
          event.preventDefault();
          if (!selected) return;
          choose.mutate(selected.id, {
            onSuccess: () => void navigate(paths.episode(showId, episodeId, 'briefing')),
          });
        }}
      >
        <fieldset className={styles.cards}>
          <legend className="visually-hidden">{t('character.legend')}</legend>
          {cast.characters.map((character) => (
            <label key={character.id} className={styles.card}>
              <input
                type="radio"
                name="character"
                value={character.id}
                className={styles.radio}
                checked={character.id === selectedId}
                onChange={() => {
                  setSelectedId(character.id);
                }}
              />
              <img className={styles.portrait} src={character.portraitUrl} alt="" />
              <CircleCheck className={styles.check} aria-hidden="true" />
              <span className={styles.details}>
                <strong className={styles.name} lang={cast.contentLanguage}>
                  {character.name}
                </strong>{' '}
                <span className={styles.badges}>
                  <Badge>{character.role}</Badge> <Badge>{formatLevelRange(character.level)}</Badge>
                </span>{' '}
                <span className={styles.bio}>{character.bio}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {selected && (
          <aside className={styles.side} aria-labelledby="character-promises">
            <div className={styles.panel}>
              <h2 id="character-promises" className={styles.panelTitle}>
                {t('character.youWill', { name: selected.name })}
              </h2>
              <FeatureList
                variant="list"
                items={selected.promises.map((promise, index) => ({
                  id: String(index),
                  icon: PROMISE_ICONS[index % PROMISE_ICONS.length],
                  title: promise,
                }))}
              />
            </div>
            {choose.isError && (
              <p className={styles.alert} role="alert">
                {t('error')}
              </p>
            )}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className={styles.submit}
              trailingIcon={<ArrowRight aria-hidden="true" />}
              disabled={choose.isPending}
            >
              {t('character.continue', { name: selected.name })}
            </Button>
          </aside>
        )}
      </form>
    </div>
  );
}
