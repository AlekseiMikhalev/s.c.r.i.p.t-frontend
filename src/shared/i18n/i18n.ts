import i18next, { type BackendModule, type ResourceKey } from 'i18next';
import { initReactI18next } from 'react-i18next';
import enCommon from '@/locales/en/common.json';
import enMockupViewer from '@/locales/en/mockupViewer.json';
import { DEFAULT_LOCALE, type Locale, SUPPORTED_LOCALES } from './locales';

/**
 * UI localisation (docs/adr/0006). English is bundled as the source and fallback language;
 * other languages are separate chunks, downloaded only by people who use them.
 * A new namespace is a JSON file per locale in `src/locales/<locale>/` plus an entry here.
 */
export const defaultNS = 'common';
export const sourceResources = { common: enCommon, mockupViewer: enMockupViewer } as const;
const namespaces = Object.keys(sourceResources);

const catalogs = import.meta.glob<ResourceKey>('/src/locales/*/*.json', { import: 'default' });

const lazyCatalogs: BackendModule = {
  type: 'backend',
  init() {
    // No options.
  },
  read(language, namespace, callback) {
    const load = catalogs[`/src/locales/${language}/${namespace}.json`];
    if (!load) {
      callback(new Error(`Missing translations: ${language}/${namespace}`), false);
      return;
    }
    load().then(
      (resources) => {
        callback(null, resources);
      },
      (error: unknown) => {
        callback(error instanceof Error ? error : new Error(String(error)), false);
      },
    );
  },
};

function syncDocumentLanguage(language: string): void {
  document.documentElement.lang = language;
  document.documentElement.dir = i18next.dir(language);
}

/** Initialises the shared i18next instance; resolves once the locale's catalogs are loaded. */
export async function initI18n(locale: Locale): Promise<void> {
  i18next.on('languageChanged', syncDocumentLanguage);
  await i18next
    .use(lazyCatalogs)
    .use(initReactI18next)
    .init({
      lng: locale,
      fallbackLng: DEFAULT_LOCALE,
      supportedLngs: SUPPORTED_LOCALES,
      ns: namespaces,
      defaultNS,
      resources: { [DEFAULT_LOCALE]: sourceResources },
      partialBundledLanguages: true,
      // React escapes output already; double escaping would garble apostrophes and quotes.
      interpolation: { escapeValue: false },
    });
}
