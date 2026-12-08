# Pack Vault

A browser-only Pokémon TCG pack-opening simulator and collection tracker. Open 5-card packs,
watch rarity-based reveal effects, keep a collection, and arrange cards into binders.
No backend, no account, no API key. Your data stays in your browser (IndexedDB).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (Vitest)
npm run e2e        # browser tests (Playwright in Microsoft Edge, includes axe accessibility scan)
npm run build      # type-check and production build
```

## How the data works

Card data lives in `data/sets/<setId>.json`, one file per set. The app reads those files and
nothing else at runtime. Card images load straight from `images.scrydex.com` (no key needed) and
are cached by the browser.

### Adding a set

1. Save the set's facts as `data/meta/<setId>.json` (id, name, series, total, release_date, logo, symbol).
   Add `"packable": false` for promo sets, which are stored but not offered as packs.
2. Parse the set page: `npm run parse-set -- <setId> <slug>`, for example
   `npm run parse-set -- me6 delta-reign`. It stops with an error if the card count does not match
   `total`, an id is missing or duplicated, or a row cannot be parsed.
3. Check the images: `node scripts/check-images.mjs <setId>`. The image host answers 200 for any id
   and serves a placeholder for cards that do not exist, so this compares each file with the
   placeholder.
4. Run `npm test`. A set with a rarity the app does not style yet fails until it is added in
   `src/lib/rarity.ts`.

Some sets have lettered card ids (for example `me55-R`); the parser accepts them.

### Pack odds

`src/lib/packs.ts` defines five slots. The first two are always Commons. After that nothing is
guaranteed: roughly one pack in four has no Rare or better, and big hits are rare. These are
sensible approximations, not official pull rates. Tune them in that one file.

### Reveal effects

Each rarity has a tier in `src/lib/rarity.ts` (0 plain, up to 6 for the biggest reveal). Effects are
pure CSS in `src/index.css`. They turn off with the Settings toggle and with the system
reduce-motion setting.

## Development shortcuts

In development only, `/open/<setId>?seed=<number>` reproduces the same pack, which the browser tests use.

## Notes

- Card art and data belong to their owners. Check the terms of the image and data sources before
  publishing this app publicly.
- The scraper reads public set pages. If the site's markup changes, `scripts/parse-set.mjs` will fail
  loudly rather than write bad data.

## Credits

- The card back (`public/images/card-back.webp`) is artwork by AtomicmonkeyTCG (deviantart.com), used here
  as a personal-project placeholder. Get the artist's permission, or replace it, before publishing.
