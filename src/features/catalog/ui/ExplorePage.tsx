import { useSuspenseQuery } from '@tanstack/react-query';
import {
  Briefcase,
  ChartNoAxesColumn,
  Coffee,
  LayoutGrid,
  Plane,
  Search,
  UsersRound,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Form, Link, useSearchParams, useSubmit } from 'react-router';
import { cefrLevelSchema } from '@/shared/api/schemas';
import { languageName } from '@/shared/lib/format';
import { Backdrop } from '@/shared/ui/Backdrop';
import { showsQueryOptions } from '../api/queries';
import { CATEGORIES, type Category } from '../api/schemas';
import { parseFilters, withFilters } from '../model/filters';
import styles from './ExplorePage.module.css';
import { FeaturedShow } from './FeaturedShow';
import { ShowCard } from './ShowCard';

const CATEGORY_ICONS: Record<Category, ReactNode> = {
  'everyday-life': <Coffee />,
  travel: <Plane />,
  relationships: <UsersRound />,
  'work-study': <Briefcase />,
};

/**
 * Browse and filter the catalogue. Filters are URL state: the category chips are links, and
 * search and level submit a GET form, so everything works with back/forward and is shareable.
 */
export function ExplorePage() {
  const { t, i18n } = useTranslation('catalog');
  const [params] = useSearchParams();
  const submit = useSubmit();
  const filters = parseFilters(params);
  const {
    data: { shows, language: contentLanguage },
  } = useSuspenseQuery(showsQueryOptions(filters));
  const featured = shows.find((show) => show.featured);
  const rest = shows.filter((show) => show !== featured);
  const hasFilters = Boolean(filters.category ?? filters.level ?? filters.q);
  const language = languageName(contentLanguage, i18n.resolvedLanguage ?? 'en', {
    inSentence: true,
  });
  const backdrop = featured?.heroImageUrl ?? shows[0]?.heroImageUrl;

  const categoryLink = (category: Category | undefined) =>
    `?${withFilters(params, { category }).toString()}`;

  return (
    <div className={styles.page}>
      {backdrop && <Backdrop src={backdrop} mode="blur" />}

      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>{t('explore.title')}</h1>
          <p className={styles.subtitle}>{t('explore.subtitle', { language })}</p>
        </div>
        <div className={styles.search}>
          <Form role="search" className={styles.searchForm} key={filters.q ?? ''}>
            {filters.category && <input type="hidden" name="category" value={filters.category} />}
            {filters.level && <input type="hidden" name="level" value={filters.level} />}
            <Search className={styles.searchIcon} aria-hidden="true" />
            <input
              type="search"
              name="q"
              defaultValue={filters.q}
              maxLength={100}
              className={styles.searchInput}
              placeholder={t('explore.search')}
              aria-label={t('explore.searchLabel')}
            />
          </Form>
        </div>
      </div>

      <div className={styles.filters}>
        <nav aria-label={t('explore.categories')}>
          <ul className={styles.chips}>
            <li>
              <Link
                className={styles.chip}
                to={categoryLink(undefined)}
                aria-current={filters.category ? undefined : 'page'}
              >
                <LayoutGrid aria-hidden="true" />
                {t('explore.all')}
              </Link>
            </li>
            {CATEGORIES.map((category) => (
              <li key={category}>
                <Link
                  className={styles.chip}
                  to={categoryLink(category)}
                  aria-current={filters.category === category ? 'page' : undefined}
                >
                  <span aria-hidden="true">{CATEGORY_ICONS[category]}</span>
                  {t(`categories.${category}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <label className={styles.level}>
          <ChartNoAxesColumn aria-hidden="true" />
          <span className="visually-hidden">{t('explore.level')}</span>
          <select
            value={filters.level ?? ''}
            onChange={(event) => {
              const level = cefrLevelSchema.safeParse(event.target.value);
              void submit(withFilters(params, { level: level.success ? level.data : undefined }));
            }}
          >
            <option value="">{t('explore.allLevels')}</option>
            {cefrLevelSchema.options.map((level) => (
              <option key={level} value={level}>
                {t('explore.levelOption', { level })}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p role="status" className="visually-hidden">
        {t('explore.results', { count: shows.length })}
      </p>

      {shows.length === 0 ? (
        <div className={styles.empty}>
          <p>{t('explore.empty')}</p>
          {hasFilters && (
            <Link className={styles.chip} to="?">
              {t('explore.clearFilters')}
            </Link>
          )}
        </div>
      ) : (
        <ul className={styles.grid}>
          {featured && (
            <li className={styles.featured}>
              <FeaturedShow show={featured} />
            </li>
          )}
          {rest.map((show) => (
            <li key={show.id}>
              <ShowCard show={show} headingLevel="h2" detailed />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
