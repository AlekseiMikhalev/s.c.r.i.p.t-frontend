import { createQueryClient } from './queryClient';

/** The app's single cache, shared by React (provider) and route loaders. Tests make their own. */
export const queryClient = createQueryClient();
