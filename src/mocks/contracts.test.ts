import { describe, expect, it } from 'vitest';
import { sessionUserSchema } from '@/features/auth/api/schemas';
import session from './data/session.json';

/**
 * Contract tests: every JSON fixture must satisfy the schema the app validates responses with,
 * so the mock backend can't drift from the types. Add a case for every new fixture.
 */
describe('mock fixtures match the app contracts', () => {
  it('session.json', () => {
    expect(sessionUserSchema.safeParse(session.user).success).toBe(true);
  });
});
