import { delay, http, HttpResponse } from 'msw';
import { db, type MockUser } from '@/mocks/db';
import { api } from './api';

/** Like the real backend: after this many failed sign-ins, answer 429 until reset. */
const MAX_FAILED_SIGN_INS = 5;

const unauthenticated = () => HttpResponse.json({ detail: 'Not authenticated' }, { status: 401 });

/** FastAPI's request-validation error shape. */
const invalid = (field: string, msg: string) =>
  HttpResponse.json(
    { detail: [{ loc: ['body', field], msg, type: 'value_error' }] },
    { status: 422 },
  );

interface Credentials {
  email?: unknown;
  password?: unknown;
  displayName?: unknown;
}

const asText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export const sessionHandlers = [
  http.get(api('/public/landing'), async () => {
    await delay();
    return HttpResponse.json(db.landing);
  }),

  http.get(api('/auth/session'), async () => {
    await delay();
    return db.session.user ? HttpResponse.json(db.session.user) : unauthenticated();
  }),

  http.post(api('/auth/sign-in'), async ({ request }) => {
    await delay();
    if (db.session.failedSignIns >= MAX_FAILED_SIGN_INS) {
      return HttpResponse.json({ detail: 'Too many attempts' }, { status: 429 });
    }
    const body = (await request.json()) as Credentials;
    const email = asText(body.email).toLowerCase();
    const account = db.session.accounts.find((candidate) => candidate.email === email);
    // Same answer for an unknown email and a wrong password: no account enumeration.
    if (!account || account.password !== body.password) {
      db.session.failedSignIns += 1;
      return HttpResponse.json({ detail: 'Invalid email or password' }, { status: 401 });
    }
    db.session.failedSignIns = 0;
    db.session.user = account.user;
    return HttpResponse.json(account.user);
  }),

  http.post(api('/auth/sign-up'), async ({ request }) => {
    await delay();
    const body = (await request.json()) as Credentials;
    const email = asText(body.email).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const displayName = asText(body.displayName);
    if (!email.includes('@')) return invalid('email', 'value is not a valid email address');
    if (password.length < 8) return invalid('password', 'String should have at least 8 characters');
    if (!displayName) return invalid('displayName', 'Field required');
    if (db.session.accounts.some((account) => account.email === email)) {
      return HttpResponse.json(
        { detail: { code: 'email_taken', message: 'Email already registered' } },
        { status: 409 },
      );
    }
    const user: MockUser = {
      id: `usr_${crypto.randomUUID()}`,
      displayName,
      avatarUrl: null,
      onboardingCompleted: false,
    };
    db.session.accounts.push({ email, password, userId: user.id, user });
    db.session.user = user;
    db.onboarding.profile = db.onboarding.newProfile();
    return HttpResponse.json(user, { status: 201 });
  }),

  // Always 202, whether or not the email has an account.
  http.post(api('/auth/password-reset'), async () => {
    await delay();
    return new HttpResponse(null, { status: 202 });
  }),

  /*
   * The emailed link carries a one-time token. The mock accepts any token except `expired`
   * (to show the 400), and, like the backend, ends the session.
   */
  http.post(api('/auth/password-reset/confirm'), async ({ request }) => {
    await delay();
    const { token, password } = (await request.json()) as { token?: unknown; password?: unknown };
    if (typeof password !== 'string' || password.length < 8) {
      return HttpResponse.json(
        { detail: [{ loc: ['body', 'password'], msg: 'Too short', type: 'string_too_short' }] },
        { status: 422 },
      );
    }
    if (typeof token !== 'string' || token === 'expired') {
      return HttpResponse.json(
        { detail: { code: 'invalid_token', message: 'This link has expired' } },
        { status: 400 },
      );
    }
    db.session.user = null;
    return new HttpResponse(null, { status: 204 });
  }),

  /*
   * The real backend answers with the provider's consent URL (accounts.google.com, …) and
   * finishes sign-in on its callback. The mock signs the demo learner in at once and sends the
   * browser straight to `next`.
   */
  http.post(api('/auth/oauth/:provider/start'), async ({ request, params }) => {
    await delay();
    if (params.provider !== 'google' && params.provider !== 'apple') {
      return HttpResponse.json({ detail: 'Unknown provider' }, { status: 404 });
    }
    const { next } = (await request.json()) as { next?: unknown };
    db.session.user = db.session.accounts[0]?.user ?? null;
    const target =
      typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/home';
    return HttpResponse.json({ authorizationUrl: target });
  }),

  http.post(api('/auth/sign-out'), async () => {
    await delay();
    db.session.user = null;
    return new HttpResponse(null, { status: 204 });
  }),
];
