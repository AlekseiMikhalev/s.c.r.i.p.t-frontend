import 'i18next';
import type { defaultNS, sourceResources } from './i18n';

// English catalogs are the source of truth for keys: `t('missing.key')` is a type error.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS;
    resources: typeof sourceResources;
  }
}
