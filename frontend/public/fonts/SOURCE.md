# The font files' source

Barlow and Barlow Semi Condensed, version 1.408, by the Barlow Project Authors
(https://github.com/jpt/barlow), under the SIL Open Font License 1.1 (OFL.txt).

- `barlow-400.woff2`, `barlow-500.woff2`, `barlow-600.woff2`,
  `barlow-semi-condensed-500.woff2`, `barlow-semi-condensed-600.woff2`: the latin
  subset (basic Latin, Latin-1, the common punctuation), font version 1.408.
- `barlow-latin-ext-400.woff2`, `barlow-latin-ext-500.woff2`,
  `barlow-latin-ext-600.woff2`, `barlow-semi-condensed-latin-ext-500.woff2`,
  `barlow-semi-condensed-latin-ext-600.woff2`: the latin-ext subset (Latin
  Extended-A and -B and more: Polish, Czech, Turkish, Romanian names), font
  version 1.408. Copied once, unchanged, from the npm packages
  `@fontsource/barlow` 5.3.1 and `@fontsource/barlow-semi-condensed` 5.3.1
  (`files/*-latin-ext-<weight>-normal.woff2`), with their `unicode-range`
  (`src/fonts.ts`). A page fetches them only for a name that uses those letters.

The panel serves these files itself (no font CDN), so it works without internet access.
