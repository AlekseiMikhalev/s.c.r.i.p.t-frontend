import { z } from 'zod';

/**
 * Building blocks shared by feature schemas.
 * URLs from the API are restricted to same-origin paths or https, so a compromised or buggy
 * response can't inject `javascript:` or `data:` URLs into links and media.
 */
export const assetUrlSchema = z.string().regex(/^(\/[^/]|https:\/\/)/, 'unsafe URL');

export const cefrLevelSchema = z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

export const levelRangeSchema = z.object({ min: cefrLevelSchema, max: cefrLevelSchema });
export type LevelRange = z.infer<typeof levelRangeSchema>;

/** BCP 47 tag of the language a piece of learning content is in, e.g. `es-ES`. */
export const languageTagSchema = z.string().regex(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/);

/** 0 = not started, 1 = finished. */
export const progressSchema = z.number().min(0).max(1);
