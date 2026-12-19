import { describe, expect, it } from 'vitest';
import { SUPPORTED_LOCALES } from '@/shared/i18n/locales';

/**
 * Every locale must translate every key of the English source catalogs, with the plural forms
 * its language needs (Russian: one/few/many/other), and nothing stale.
 */
const catalogs = import.meta.glob<Record<string, unknown>>('./*/*.json', {
  eager: true,
  import: 'default',
});

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

function flatten(tree: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? flatten(value as Record<string, unknown>, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

/** Expected keys in `locale` for the English keys: plural keys expand to that locale's forms. */
function expectedKeys(englishKeys: string[], locale: string): string[] {
  const forms = new Intl.PluralRules(locale).resolvedOptions().pluralCategories;
  const keys = new Set<string>();
  for (const key of englishKeys) {
    if (PLURAL_SUFFIX.test(key)) {
      for (const form of forms) keys.add(key.replace(PLURAL_SUFFIX, `_${form}`));
    } else {
      keys.add(key);
    }
  }
  return [...keys].sort();
}

const namespaces = Object.keys(catalogs)
  .filter((path) => path.startsWith('./en/'))
  .map((path) => path.slice('./en/'.length, -'.json'.length));

describe('translation catalogs', () => {
  it('has namespaces to check', () => {
    expect(namespaces).toContain('common');
  });

  describe.each(SUPPORTED_LOCALES.filter((locale) => locale !== 'en'))('%s', (locale) => {
    it.each(namespaces)('translates every key of %s', (namespace) => {
      const english = catalogs[`./en/${namespace}.json`];
      const translated = catalogs[`./${locale}/${namespace}.json`];
      expect(translated, `missing src/locales/${locale}/${namespace}.json`).toBeDefined();
      if (!english || !translated) return;

      expect(flatten(translated).sort()).toEqual(expectedKeys(flatten(english), locale));
    });
  });

  it('expands plural keys to each language’s forms', () => {
    expect(expectedKeys(['words_one', 'words_other'], 'ru')).toEqual([
      'words_few',
      'words_many',
      'words_one',
      'words_other',
    ]);
  });
});
