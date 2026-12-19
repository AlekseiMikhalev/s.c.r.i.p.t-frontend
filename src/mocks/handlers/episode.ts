import { delay, http, HttpResponse, type JsonBodyType } from 'msw';
import { db } from '@/mocks/db';
import { api } from './api';
import { localize, requestLocale } from './localize';

/*
 * Episode endpoints. The mock has one fully scripted episode (La Nueva Vida S1E2) and serves its
 * script, practice and decision for every episode, with the real episode's title and number.
 */

const JOURNEY = ['watch', 'practice', 'decide', 'recap'];
type Verdict = 'great' | 'almost' | 'retry';

const notFound = () => HttpResponse.json({ detail: 'Not found' }, { status: 404 });
const unauthenticated = () => HttpResponse.json({ detail: 'Not authenticated' }, { status: 401 });

const key = (showId: string, episodeId: string) => `${showId}/${episodeId}`;

function findEpisode(showId: unknown, episodeId: unknown) {
  const show = db.catalog.shows.find((candidate) => candidate.id === showId);
  if (!show) return null;
  const episodes = show.seasons.flatMap((season) =>
    season.episodes.map((episode) => ({ ...episode, seasonNumber: season.number })),
  );
  const index = episodes.findIndex((episode) => episode.id === episodeId);
  const episode = episodes[index];
  if (!episode) return null;
  return { show, episode, next: episodes[index + 1] ?? null };
}

function character(showId: string) {
  const id = db.episodes.characterByShow.get(showId);
  return db.episodes.characters.find((candidate) => candidate.id === id) ?? null;
}

/** Localises fixture data and fills in the learner's character name. */
function render(value: unknown, request: Request, showId: string): JsonBodyType {
  const name = character(showId)?.name ?? db.episodes.characters[0]?.name ?? '';
  const json = JSON.stringify(localize(value, requestLocale(request)));
  return JSON.parse(json.replaceAll('{character}', name)) as JsonBodyType;
}

function completed(showId: string, episodeId: string) {
  const steps = db.episodes.completedSteps.get(key(showId, episodeId)) ?? new Set<string>();
  return JOURNEY.filter((step) => steps.has(step));
}

function complete(showId: string, episodeId: string, step: string) {
  const id = key(showId, episodeId);
  const steps = db.episodes.completedSteps.get(id) ?? new Set<string>();
  steps.add(step);
  db.episodes.completedSteps.set(id, steps);
}

const SCORES: Record<Verdict, number> = { great: 100, almost: 75, retry: 45 };
const average = (values: number[]) =>
  values.length === 0
    ? 0
    : Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);

interface Params {
  showId: string;
  episodeId: string;
}

export const episodeHandlers = [
  http.get(api('/shows/:showId/characters'), async ({ params, request }) => {
    await delay();
    const showId = String(params.showId);
    const show = db.catalog.shows.find((candidate) => candidate.id === showId);
    if (!show) return notFound();
    return HttpResponse.json(
      render(
        {
          contentLanguage: show.contentLanguage,
          selectedCharacterId: db.episodes.characterByShow.get(showId) ?? null,
          characters: db.episodes.characters,
        },
        request,
        showId,
      ),
    );
  }),

  http.put(api('/shows/:showId/character'), async ({ params, request }) => {
    await delay();
    if (!db.session.user) return unauthenticated();
    const { characterId } = (await request.json()) as { characterId?: unknown };
    if (!db.episodes.characters.some((candidate) => candidate.id === characterId)) {
      return HttpResponse.json(
        {
          detail: [{ loc: ['body', 'characterId'], msg: 'Unknown character', type: 'value_error' }],
        },
        { status: 422 },
      );
    }
    db.episodes.characterByShow.set(String(params.showId), String(characterId));
    return HttpResponse.json({ selectedCharacterId: characterId });
  }),

  http.get<Params>(api('/shows/:showId/episodes/:episodeId'), async ({ params, request }) => {
    await delay();
    const found = findEpisode(params.showId, params.episodeId);
    if (!found) return notFound();
    const { show, episode, next } = found;
    const content = db.episodes.content;
    const chosen = character(show.id);
    return HttpResponse.json(
      render(
        {
          show: { id: show.id, title: show.title, heroImageUrl: show.heroImageUrl },
          contentLanguage: show.contentLanguage,
          id: episode.id,
          seasonNumber: episode.seasonNumber,
          number: episode.number,
          title: episode.title,
          synopsis: content.synopsis,
          summary: content.summary,
          level: show.level,
          durationMinutes: episode.durationMinutes,
          topic: content.topic,
          objectives: content.objectives,
          keyMoments: content.keyMoments,
          vocabulary: content.terms,
          grammarFocus: content.grammarFocus,
          character: chosen && { id: chosen.id, name: chosen.name },
          completedSteps: completed(show.id, episode.id),
          nextEpisode: next && {
            id: next.id,
            number: next.number,
            title: next.title,
            summary: next.summary,
            imageUrl: '/images/content/la-nueva-vida-s1e2-trip.webp',
          },
        },
        request,
        show.id,
      ),
    );
  }),

  http.get<Params>(
    api('/shows/:showId/episodes/:episodeId/script'),
    async ({ params, request }) => {
      await delay();
      const found = findEpisode(params.showId, params.episodeId);
      if (!found) return notFound();
      const { content } = db.episodes;
      const progress = db.catalog.progress.get(key(params.showId, params.episodeId)) ?? 0;
      return HttpResponse.json(
        render(
          {
            durationSeconds: content.durationSeconds,
            videoUrl: content.videoUrl,
            posterUrl: content.posterUrl,
            cues: content.cues,
            terms: content.terms,
            savedTermIds: [...db.vocabulary],
            resumeAtSeconds: progress >= 1 ? 0 : Math.floor(progress * content.durationSeconds),
          },
          request,
          params.showId,
        ),
      );
    },
  ),

  http.put<Params>(
    api('/shows/:showId/episodes/:episodeId/position'),
    async ({ params, request }) => {
      await delay();
      if (!findEpisode(params.showId, params.episodeId)) return notFound();
      const { positionSeconds } = (await request.json()) as { positionSeconds?: unknown };
      if (typeof positionSeconds === 'number') {
        const progress = Math.min(positionSeconds / db.episodes.content.durationSeconds, 0.99);
        db.catalog.progress.set(key(params.showId, params.episodeId), progress);
      }
      return new HttpResponse(null, { status: 204 });
    },
  ),

  http.post<Params & { step: string }>(
    api('/shows/:showId/episodes/:episodeId/steps/:step/complete'),
    async ({ params }) => {
      await delay();
      if (!findEpisode(params.showId, params.episodeId)) return notFound();
      if (!JOURNEY.includes(params.step)) return notFound();
      complete(params.showId, params.episodeId, params.step);
      return HttpResponse.json({ completedSteps: completed(params.showId, params.episodeId) });
    },
  ),

  http.get<Params>(
    api('/shows/:showId/episodes/:episodeId/practice'),
    async ({ params, request }) => {
      await delay();
      if (!findEpisode(params.showId, params.episodeId)) return notFound();
      const { content } = db.episodes;
      // Scoring rules stay on the server.
      const turns = content.turns.map(({ id, speaker, line, suggestions, support }) => ({
        id,
        speaker,
        line,
        suggestions,
        support,
      }));
      return HttpResponse.json(
        render({ sceneImageUrl: content.sceneImageUrl, turns }, request, params.showId),
      );
    },
  ),

  http.post<Params & { turnId: string }>(
    api('/shows/:showId/episodes/:episodeId/practice/:turnId/answers'),
    async ({ params, request }) => {
      await delay();
      if (!findEpisode(params.showId, params.episodeId)) return notFound();
      const turn = db.episodes.content.turns.find((candidate) => candidate.id === params.turnId);
      if (!turn) return notFound();
      const locale = requestLocale(request);

      let transcript: string;
      if (request.headers.get('Content-Type')?.startsWith('multipart/form-data')) {
        // Speech recognition stand-in: a recording "says" the first suggestion.
        transcript = turn.suggestions[1]?.text ?? turn.suggestions[0]?.text ?? '';
      } else {
        const body = (await request.json()) as { text?: unknown };
        transcript = typeof body.text === 'string' ? body.text.trim() : '';
      }
      if (!transcript) {
        return HttpResponse.json(
          { detail: [{ loc: ['body', 'text'], msg: 'Field required', type: 'missing' }] },
          { status: 422 },
        );
      }

      const suggestion = turn.suggestions.find((candidate) => candidate.text === transcript);
      const matches = new RegExp(turn.pattern, 'i').test(transcript);
      const verdict: Verdict = matches
        ? 'great'
        : transcript.split(/\s+/).length > 1
          ? 'almost'
          : 'retry';
      const id = key(params.showId, params.episodeId);
      const answers = db.episodes.answers.get(id) ?? new Map<string, Verdict>();
      answers.set(turn.id, verdict);
      db.episodes.answers.set(id, answers);

      const expected = turn.expected[locale];
      const feedback = {
        great: {
          en: { title: 'Great!', body: `You used ${expected} correctly.` },
          ru: { title: 'Отлично!', body: `Вы правильно использовали ${expected}.` },
        },
        almost: {
          en: { title: 'Almost there', body: `Good effort! Try using ${expected}.` },
          ru: { title: 'Почти', body: `Хорошая попытка! Попробуйте использовать ${expected}.` },
        },
        retry: {
          en: { title: 'Let’s try again', body: `Answer with a full sentence using ${expected}.` },
          ru: { title: 'Попробуем ещё раз', body: `Ответьте полным предложением: ${expected}.` },
        },
      }[verdict][locale];
      return HttpResponse.json({
        verdict,
        transcript,
        translation: suggestion ? suggestion.translation[locale] : '',
        ...feedback,
      });
    },
  ),

  http.get<Params>(
    api('/shows/:showId/episodes/:episodeId/decision'),
    async ({ params, request }) => {
      await delay();
      if (!findEpisode(params.showId, params.episodeId)) return notFound();
      const { decision, sceneImageUrl } = db.episodes.content;
      // The story text is only revealed in the recap.
      const options = decision.options.map((option) => ({ ...option, story: undefined }));
      return HttpResponse.json(
        render(
          {
            ...decision,
            options,
            sceneImageUrl,
            chosenOptionId: db.episodes.decisions.get(key(params.showId, params.episodeId)) ?? null,
          },
          request,
          params.showId,
        ),
      );
    },
  ),

  http.post<Params>(
    api('/shows/:showId/episodes/:episodeId/decision'),
    async ({ params, request }) => {
      await delay();
      if (!db.session.user) return unauthenticated();
      if (!findEpisode(params.showId, params.episodeId)) return notFound();
      const { optionId } = (await request.json()) as { optionId?: unknown };
      if (!db.episodes.content.decision.options.some((option) => option.id === optionId)) {
        return HttpResponse.json(
          { detail: [{ loc: ['body', 'optionId'], msg: 'Unknown option', type: 'value_error' }] },
          { status: 422 },
        );
      }
      const id = key(params.showId, params.episodeId);
      db.episodes.decisions.set(id, String(optionId));
      complete(params.showId, params.episodeId, 'decide');
      // Finishing the story finishes the episode for the catalogue.
      db.catalog.progress.set(id, 1);
      return HttpResponse.json({ completedSteps: completed(params.showId, params.episodeId) });
    },
  ),

  http.get<Params>(api('/shows/:showId/episodes/:episodeId/recap'), async ({ params, request }) => {
    await delay();
    if (!findEpisode(params.showId, params.episodeId)) return notFound();
    const id = key(params.showId, params.episodeId);
    const { content } = db.episodes;
    const optionId = db.episodes.decisions.get(id) ?? content.decision.options[0]?.id;
    const option = content.decision.options.find((candidate) => candidate.id === optionId);
    const verdicts = [...(db.episodes.answers.get(id)?.values() ?? [])];
    const speaking = average(verdicts.map((verdict) => SCORES[verdict]));
    const comprehension = completed(params.showId, params.episodeId).includes('watch') ? 85 : 60;
    const vocabularyGrammar = Math.round((speaking + 82) / 2);
    const mastery = Math.round((comprehension + speaking + vocabularyGrammar) / 3);
    return HttpResponse.json(
      render(
        {
          story: option?.story ?? '',
          mastery,
          masteryNote:
            mastery >= 75
              ? {
                  en: 'Great work! You’re getting more comfortable with real Spanish.',
                  ru: 'Отличная работа! Вы всё увереннее понимаете живой испанский.',
                }
              : {
                  en: 'Good start! Replay the practice to build confidence.',
                  ru: 'Хорошее начало! Повторите практику, чтобы закрепить.',
                },
          learned: {
            vocabularyCount: content.terms.length,
            vocabularySample: content.terms.slice(0, 5).map((term) => term.term),
            ...content.learned,
          },
          performance: { comprehension, speaking, vocabularyGrammar },
          takeaways: content.takeaways,
        },
        request,
        params.showId,
      ),
    );
  }),

  http.post(api('/me/vocabulary'), async ({ request }) => {
    await delay();
    if (!db.session.user) return unauthenticated();
    const { termId } = (await request.json()) as { termId?: unknown };
    if (typeof termId !== 'string') return notFound();
    db.vocabulary.add(termId);
    return new HttpResponse(null, { status: 204 });
  }),

  http.delete(api('/me/vocabulary/:termId'), async ({ params }) => {
    await delay();
    if (!db.session.user) return unauthenticated();
    db.vocabulary.delete(String(params.termId));
    return new HttpResponse(null, { status: 204 });
  }),
];
