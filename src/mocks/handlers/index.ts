import { accountHandlers } from './account';
import { activityHandlers } from './activity';
import { catalogHandlers } from './catalog';
import { episodeHandlers } from './episode';
import { learningHandlers } from './learning';
import { onboardingHandlers } from './onboarding';
import { sessionHandlers } from './session';

/** Every mocked endpoint, one module per backend domain. */
export const handlers = [
  ...sessionHandlers,
  ...onboardingHandlers,
  ...catalogHandlers,
  ...episodeHandlers,
  ...learningHandlers,
  ...activityHandlers,
  ...accountHandlers,
];
