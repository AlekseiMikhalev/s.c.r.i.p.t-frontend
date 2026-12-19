import { sessionHandlers } from './session';

/** Every mocked endpoint, one module per backend domain. */
export const handlers = [...sessionHandlers];
