import { z } from 'zod';

/**
 * Build-time configuration. Everything prefixed `VITE_` ends up in the public bundle, so nothing
 * secret may ever be configured here. Invalid values fail fast at startup instead of at first use.
 */
const envSchema = z.object({
  VITE_API_BASE_URL: z
    .string()
    .regex(/^(\/[^/]|https:\/\/)/, 'must be a root-relative path or an https:// URL')
    .default('/api/v1'),
});

export function parseEnv(source: Record<string, unknown>) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
  }
  return { apiBaseUrl: result.data.VITE_API_BASE_URL.replace(/\/+$/, '') } as const;
}

export const env = parseEnv(import.meta.env);
