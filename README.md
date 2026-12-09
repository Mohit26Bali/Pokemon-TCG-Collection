# Pack Vault

A browser-only Pokémon TCG pack-opening simulator and collection tracker. Open 5-card packs,
watch rarity-based reveal effects, keep a collection, and arrange cards into binders.
No backend, no account, no API key. Your data stays in your browser (IndexedDB).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 (home page), /packs lists the sets
npm test           # unit tests (Vitest)
npm run e2e        # browser tests (Playwright in Microsoft Edge, includes axe accessibility scan)
npm run build      # type-check and production build
```

## How the data works

Card data lives in `data/sets/<setId>.json`, one file per set. `data/set-index.json` is a small generated
list of those sets (no cards), and it is all the app loads at startup. A set's cards are fetched the first time
that set is needed (opening a pack, the collection page, a binder holding its cards), so the first load stays
small however many sets there are. Card images load straight from `images.scrydex.com` (no key needed) and are
cached by the browser.

### Adding sets

The quick way, from set ids only:

```bash
node scripts/add-set.mjs --list              # sets on the site that are not added yet, by series
node scripts/add-set.mjs ex16 ex15           # add specific sets
node scripts/add-set.mjs --series "EX"       # add every missing set in a series
```

For each set it reads the name, series, release date and card count from the public pages, writes
`data/meta/<id>.json`, parses every card into `data/sets/<id>.json`, rebuilds `data/set-index.json` and checks that
every image is real. It stops with a message if a count or image does not match. If a set page is broken on the site
(Deoxys, `ex8`) it rebuilds the set from the card pages instead.

By hand: save the set's facts as `data/meta/<setId>.json`, then
`npm run parse-set -- <setId> <slug>` and `node scripts/check-images.mjs <setId>`.

Afterwards run `npm test`. A set with a rarity the app does not style yet fails until it is added in
`src/lib/rarity.ts`. If you edit a set file by hand, run `npm run build-index`; a test fails when the index is stale.

Galleries and vaults (Trainer Gallery, Galarian Gallery, Shiny Vault) are stored as their own sets but come out of a
main set's packs: add `"parent": "<main set id>"` to the child's facts file (e.g. `swsh12tg` → `swsh12`). A pack from the
main set then has a 25% chance (`BONUS_RATE` in `src/lib/packs.ts`) of putting one of the child's cards in its fourth
slot, and the collection, set completion and card totals count the main set and its children together.

Promo sets, starter decks and Energy sets are stored but not offered as packs: set `"packable": false` in the
set's facts file (promos are marked automatically).

### Pack odds

`src/lib/packs.ts` defines five slots per pack. The first two are always Commons; after that nothing is guaranteed,
and roughly one pack in four has nothing rare.

Modern sets (Scarlet & Violet, Mega Evolution) use community-measured per-pack rates for their big hits, set exactly in
the fifth slot's `hits` table: Double Rare 20%, Illustration Rare 10.5%, Ultra Rare 8.5%, Special Illustration Rare
1.25%, Hyper Rare and Mega Hyper Rare 0.4% each. These are not official (The Pokémon Company does not publish rates)
and vary by set. Unit tests simulate 20,000 packs and check every rate stays within a tolerance, so they cannot drift.
Sets from other eras (V, VMAX, GX, EX and vintage) use my own approximate weights; a gallery or vault adds the
bonus slot described above.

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

## Colour themes

The accent colour is one set of variables in `src/index.css`. Yellow is the default; red, blue and magenta are
`[data-theme]` blocks below it, and Settings has a picker (the choice is saved in the browser and applied before
first paint). To add a theme, add a block with the same five variables, add it to `THEMES` in
`src/hooks/useTheme.ts`, and run `npm test`: a test checks every theme is complete and readable.

## Backup and restore

Everything you collect (cards, pack history, binders) and your settings live only in the browser, in IndexedDB.
Settings → "Save a backup" downloads one JSON file; "Restore from a backup…" reads it back. A restore replaces
everything in the browser, so it shows what you have now against what the file contains and asks first. The file
is checked strictly before anything is touched (format, version, card ids, counts, dates, binder sizes); cards from
sets this version doesn't know are left out and reported. Code: `src/db/backup.ts`.
