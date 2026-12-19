import { delay, http, HttpResponse } from 'msw';
import { db } from '@/mocks/db';
import { api } from './api';
import { localize, requestLocale } from './localize';

const LEVELS = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
const GOALS = new Set(['speak', 'understand', 'travel']);

const unauthenticated = () => HttpResponse.json({ detail: 'Not authenticated' }, { status: 401 });

const invalid = (field: string, msg: string) =>
  HttpResponse.json(
    { detail: [{ loc: ['body', field], msg, type: 'value_error' }] },
    { status: 422 },
  );

/** Crude stand-in for speech scoring: longer answers read as a higher level. */
function scoreLevel(answerLengths: readonly number[]): string {
  const average =
    answerLengths.reduce((sum, length) => sum + length, 0) / (answerLengths.length || 1);
  if (average > 80) return 'B1';
  if (average > 30) return 'A2';
  return 'A1';
}

/** A recording counts as a fluent, medium-length answer. */
const RECORDING_LENGTH = 60;

export const onboardingHandlers = [
  http.get(api('/onboarding/options'), async ({ request }) => {
    await delay();
    return HttpResponse.json(localize(db.onboarding.options, requestLocale(request)));
  }),

  http.get(api('/me/learning-profile'), async () => {
    await delay();
    if (!db.session.user) return unauthenticated();
    return HttpResponse.json(db.onboarding.profile);
  }),

  http.patch(api('/me/learning-profile'), async ({ request }) => {
    await delay();
    if (!db.session.user) return unauthenticated();
    const update = (await request.json()) as Record<string, unknown>;
    const profile = { ...db.onboarding.profile };

    if ('level' in update) {
      if (
        update.level !== null &&
        (typeof update.level !== 'string' || !LEVELS.has(update.level))
      ) {
        return invalid('level', 'Input should be a CEFR level');
      }
      profile.level = update.level;
      profile.levelSource = update.level === null ? null : 'self';
    }
    if ('goal' in update) {
      if (update.goal !== null && (typeof update.goal !== 'string' || !GOALS.has(update.goal))) {
        return invalid('goal', 'Input should be a known goal');
      }
      profile.goal = update.goal;
    }
    if (typeof update.targetLanguage === 'string') profile.targetLanguage = update.targetLanguage;
    if (Array.isArray(update.interests)) profile.interests = update.interests.map(String);
    if ('dailyMinutes' in update) {
      profile.dailyMinutes = typeof update.dailyMinutes === 'number' ? update.dailyMinutes : null;
    }

    db.onboarding.profile = profile;
    return HttpResponse.json(profile);
  }),

  http.get(api('/onboarding/voice-assessment'), async () => {
    await delay();
    if (!db.session.user) return unauthenticated();
    db.onboarding.answers.clear();
    return HttpResponse.json(db.onboarding.voiceAssessment);
  }),

  http.post(api('/onboarding/voice-assessment/answers'), async ({ request }) => {
    await delay();
    if (!db.session.user) return unauthenticated();
    let promptId: unknown;
    let length: number;
    if (request.headers.get('Content-Type')?.startsWith('multipart/form-data')) {
      const form = await request.formData();
      promptId = form.get('promptId');
      length = RECORDING_LENGTH;
    } else {
      const body = (await request.json()) as { promptId?: unknown; text?: unknown };
      promptId = body.promptId;
      length = typeof body.text === 'string' ? body.text.length : 0;
    }
    const known = db.onboarding.voiceAssessment.prompts.some((prompt) => prompt.id === promptId);
    if (!known) return invalid('promptId', 'Unknown prompt');
    db.onboarding.answers.set(String(promptId), length);
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(api('/onboarding/voice-assessment/complete'), async () => {
    await delay();
    if (!db.session.user) return unauthenticated();
    if (db.onboarding.answers.size === 0) {
      return HttpResponse.json({ detail: 'No answers yet' }, { status: 409 });
    }
    const level = scoreLevel([...db.onboarding.answers.values()]);
    db.onboarding.profile = { ...db.onboarding.profile, level, levelSource: 'assessment' };
    return HttpResponse.json({ level });
  }),

  http.post(api('/me/onboarding/complete'), async () => {
    await delay();
    const { user } = db.session;
    if (!user) return unauthenticated();
    user.onboardingCompleted = true;
    // Defaults for whatever the learner skipped.
    db.onboarding.profile = {
      ...db.onboarding.profile,
      level: db.onboarding.profile.level ?? 'A1',
      goal: db.onboarding.profile.goal ?? 'speak',
      dailyMinutes: db.onboarding.profile.dailyMinutes ?? 10,
    };
    return HttpResponse.json(user);
  }),
];
