import { delay, http, HttpResponse } from 'msw';
import { db } from '@/mocks/db';
import { api } from './api';
import { localize, requestLocale } from './localize';

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
type Show = (typeof db.catalog.shows)[number];

const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

function summary(show: Show) {
  const {
    id,
    title,
    contentLanguage,
    tagline,
    imageUrl,
    heroImageUrl,
    level,
    categories,
    featured,
  } = show;
  const episodeCount = show.seasons.reduce((count, season) => count + season.episodes.length, 0);
  return {
    id,
    title,
    contentLanguage,
    tagline,
    imageUrl,
    heroImageUrl,
    level,
    categories,
    featured,
    episodeCount,
    firstEpisodeId: show.seasons[0]?.episodes[0]?.id ?? null,
  };
}

function withProgress(show: Show) {
  return show.seasons.map((season) => ({
    number: season.number,
    episodes: season.episodes.map((episode) => ({
      ...episode,
      progress: db.catalog.progress.get(`${show.id}/${episode.id}`) ?? 0,
    })),
  }));
}

function findShow(showId: string | readonly string[] | undefined) {
  return db.catalog.shows.find((show) => show.id === showId);
}

const notFound = () => HttpResponse.json({ detail: 'Show not found' }, { status: 404 });

export const catalogHandlers = [
  http.get(api('/me/home'), async ({ request }) => {
    await delay();
    const locale = requestLocale(request);
    const current = db.catalog.continueWatching;
    const show = current && findShow(current.showId);
    const season =
      show && withProgress(show).find((s) => s.episodes.some((e) => e.id === current.episodeId));
    const episode = season?.episodes.find((e) => e.id === current?.episodeId);

    return HttpResponse.json(
      localize(
        {
          heroImageUrl: (show ?? db.catalog.shows[0])?.heroImageUrl,
          learner: db.catalog.learner,
          continueWatching:
            show && season && episode
              ? {
                  show: { id: show.id, title: show.title, contentLanguage: show.contentLanguage },
                  seasonNumber: season.number,
                  episode,
                }
              : null,
          recommended: db.catalog.recommended
            .map((id) => findShow(id))
            .filter((item) => item !== undefined)
            .map(summary),
        },
        locale,
      ),
    );
  }),

  http.get(api('/shows'), async ({ request }) => {
    await delay();
    const locale = requestLocale(request);
    const params = new URL(request.url).searchParams;
    const category = params.get('category');
    const level = LEVELS.indexOf(params.get('level') ?? '');
    const query = fold(params.get('q') ?? '');

    const shows = db.catalog.shows
      .filter((show) => !category || show.categories.includes(category))
      .filter(
        (show) =>
          level < 0 ||
          (LEVELS.indexOf(show.level.min) <= level && level <= LEVELS.indexOf(show.level.max)),
      )
      .filter((show) =>
        [show.title, show.tagline[locale], show.topics[locale]].some((text) =>
          fold(text).includes(query),
        ),
      )
      .map(summary);
    return HttpResponse.json({
      language: db.catalog.learner.language,
      shows: localize(shows, locale),
    });
  }),

  http.get(api('/shows/:showId'), async ({ request, params }) => {
    await delay();
    const show = findShow(params.showId);
    if (!show) return notFound();
    return HttpResponse.json(
      localize(
        {
          ...summary(show),
          description: show.description,
          about: show.about,
          learningFocus: show.learningFocus,
          topics: show.topics,
          minutesPerEpisode: show.minutesPerEpisode,
          seasons: withProgress(show),
          inMyLearning: db.catalog.learningList.has(show.id),
        },
        requestLocale(request),
      ),
    );
  }),

  http.put(api('/me/learning-list/:showId'), async ({ params }) => {
    await delay();
    const show = findShow(params.showId);
    if (!show) return notFound();
    db.catalog.learningList.add(show.id);
    return new HttpResponse(null, { status: 204 });
  }),

  http.delete(api('/me/learning-list/:showId'), async ({ params }) => {
    await delay();
    const show = findShow(params.showId);
    if (!show) return notFound();
    db.catalog.learningList.delete(show.id);
    return new HttpResponse(null, { status: 204 });
  }),
];
