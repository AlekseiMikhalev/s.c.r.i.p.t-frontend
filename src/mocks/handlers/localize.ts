import type { JsonBodyType } from 'msw';

type Locale = 'en' | 'ru';

/** The UI locale the client asked for, as FastAPI will read it from `Accept-Language`. */
export function requestLocale(request: Request): Locale {
  return request.headers.get('Accept-Language')?.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

function isTranslation(value: object): value is Record<Locale, string> {
  const keys = Object.keys(value);
  return keys.length === 2 && keys.includes('en') && keys.includes('ru');
}

/** Replaces every `{ en, ru }` pair in fixture data with the string for `locale`. */
export function localize(value: unknown, locale: Locale): JsonBodyType {
  if (Array.isArray(value)) return value.map((item) => localize(item, locale));
  if (typeof value === 'object' && value !== null) {
    if (isTranslation(value)) return value[locale];
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, localize(item, locale)]),
    );
  }
  return value as JsonBodyType;
}
