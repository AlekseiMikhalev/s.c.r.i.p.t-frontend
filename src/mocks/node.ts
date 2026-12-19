import { setupServer } from 'msw/node';
import { handlers } from './handlers';

/** The mock backend for Vitest. Override per test with `server.use(...)`. */
export const server = setupServer(...handlers);
