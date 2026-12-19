# 0006. Localise the UI with i18next

- Status: Accepted
- Date: 2026-12-18

## Context

The UI ships in English and Russian from the start, with more languages later. Russian needs proper plural forms (one/few/many/other). The product also teaches a _target_ language (Spanish), which must not be confused with the UI language: a Russian-speaking learner sees Russian UI around Spanish story content.

## Decision

- **i18next + react-i18next.** Plurals use `Intl.PluralRules`, which needs no build plugin, and the typing makes `t('unknown.key')` a compile error.
- **Catalogs:** `src/locales/<locale>/<namespace>.json`, one namespace per feature plus `common`. English is the source language: it is bundled and is the fallback. Other languages load as separate chunks, only for people who use them. A new namespace is a JSON file per locale plus an entry in `src/shared/i18n/i18n.ts`.
- **`src/locales/catalogs.test.ts`** fails when any locale misses a key, keeps a stale key, or lacks a plural form its language needs.
- **Locale detection:** saved choice (`localStorage`), then the browser languages, then English. Once accounts exist, the learner's saved preference from the API wins. `<html lang>` follows the UI language.
- **Content language is data, not UI copy.** Target-language text from the API is rendered with `lang` on its element (e.g. `<p lang="es">`) so screen readers pronounce it correctly. It is never put in the catalogs.
- **Formatting** of dates, numbers, currencies and relative times uses `Intl` with the current UI locale, never hand-made strings.

## Alternatives considered

- **Lingui:** small runtime and ICU messages, but its macros need a compiler plugin, which is a risk with Vite 8's toolchain.
- **FormatJS (react-intl):** solid ICU support, weaker key typing, similar size.
- **Hand-rolled message objects:** no plural rules, interpolation or lazy loading; it would end up rebuilding i18next.

## Consequences

- No user-facing string goes in JSX; it goes in a catalog (and in every locale, enforced by the test).
- Adding a language means one folder of JSON files plus one entry in `SUPPORTED_LOCALES`.
- Translators work on plain JSON files, ready for a TMS later.
