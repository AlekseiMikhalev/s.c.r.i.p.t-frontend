import { z } from 'zod';
import { cefrLevelSchema } from '@/shared/api/schemas';
import { categorySchema } from '../api/schemas';

/** Explore filters live in the URL (shareable, back button works). Invalid values are dropped. */
const filtersSchema = z.object({
  category: categorySchema.optional().catch(undefined),
  level: cefrLevelSchema.optional().catch(undefined),
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .catch(undefined)
    .transform((value) => (value === '' ? undefined : value)),
});
export type ShowFilters = z.infer<typeof filtersSchema>;

export function parseFilters(params: URLSearchParams): ShowFilters {
  return filtersSchema.parse({
    category: params.get('category') ?? undefined,
    level: params.get('level') ?? undefined,
    q: params.get('q') ?? undefined,
  });
}

/** Writes `changes` into `params`, removing keys whose value is empty. */
export function withFilters(params: URLSearchParams, changes: Partial<ShowFilters>) {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(changes)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return next;
}
