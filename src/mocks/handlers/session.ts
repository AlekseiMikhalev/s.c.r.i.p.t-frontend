import { delay, http, HttpResponse } from 'msw';
import { db } from '@/mocks/db';
import { api } from './api';

export const sessionHandlers = [
  http.get(api('/auth/session'), async () => {
    await delay();
    if (!db.session.user) {
      return HttpResponse.json({ detail: 'Not authenticated' }, { status: 401 });
    }
    return HttpResponse.json(db.session.user);
  }),
];
