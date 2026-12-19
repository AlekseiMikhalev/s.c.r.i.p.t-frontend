# 0009. Self-host DM Sans

- Status: Accepted
- Date: 2026-12-18

## Context

Every approved mockup uses DM Sans. Loading it from Google Fonts would send every learner's IP address to a third party (a GDPR concern), add a cross-origin connection before first paint, and need a CSP exception.

## Decision

- Self-host the variable font through `@fontsource-variable/dm-sans` (OFL-1.1, about 40 kB per subset, files served from our origin). It is imported once in `main.tsx`.
- Headings use DM Sans too; the mockups do not use Playfair Display, so it is dropped from the tokens.
- DM Sans has no Cyrillic glyphs, so Russian UI text falls back to the system sans-serif (`--font-sans`). Revisit if a Cyrillic companion font is wanted (Inter, Manrope and Onest have similar proportions).

## Alternatives considered

- **Google Fonts CDN:** a privacy concern, an extra origin in the CSP, and slower first paint.
- **System fonts only:** no download, but the brand typography would be lost.

## Consequences

`font-src 'self'` holds in the CSP. The variable font covers every weight with one file per subset.
