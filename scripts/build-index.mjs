// Builds data/set-index.json: the small list of sets (no cards) the app loads at startup.
// Each set's cards are loaded only when that set is opened. Re-run after adding or changing a set;
// parse-set.mjs and add-set.mjs do it for you.
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

export async function buildIndex() {
  const files = (await readdir('data/sets')).filter((f) => f.endsWith('.json'))
  const sets = []
  for (const f of files) {
    const { cards, ...info } = JSON.parse(await readFile(`data/sets/${f}`, 'utf8'))
    sets.push({
      id: info.id,
      name: info.name,
      series: info.series,
      total: info.total,
      release_date: info.release_date,
      logo: info.logo,
      symbol: info.symbol,
      ...(info.packable === false ? { packable: false } : {}),
      // Galleries and vaults name the main set whose packs they come from.
      ...(info.parent ? { parent: info.parent } : {}),
    })
  }
  sets.sort((a, b) => b.release_date.localeCompare(a.release_date) || a.id.localeCompare(b.id))
  await writeFile('data/set-index.json', JSON.stringify(sets, null, 1) + '\n')
  return sets.length
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`set-index.json: ${await buildIndex()} sets`)
