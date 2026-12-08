// Usage: node scripts/parse-set.mjs <setId> <expansion-slug>
//   e.g. node scripts/parse-set.mjs me6 delta-reign
// Reads data/meta/<setId>.json (set facts), fetches the public set page once,
// and writes data/sets/<setId>.json. The app only ever reads that JSON.
import { readFile, writeFile } from 'node:fs/promises'
import { buildIndex } from './build-index.mjs'

const [setId, slug] = process.argv.slice(2)
if (!setId || !slug) {
  console.error('Usage: node scripts/parse-set.mjs <setId> <expansion-slug>')
  process.exit(1)
}

const IMG = 'https://images.scrydex.com/pokemon'
const meta = JSON.parse(await readFile(`data/meta/${setId}.json`, 'utf8'))

// Ids can hold symbols (the Unown cards are ex10-? and ex10-!), so they are encoded in URLs.
const imageUrls = (id) => {
  const k = encodeURIComponent(id)
  return { small: `${IMG}/${k}/small`, medium: `${IMG}/${k}/medium`, large: `${IMG}/${k}/large` }
}

// The site occasionally spells a rarity differently on one card (e.g. "Illustration rare").
const RARITY_ALIASES = {
  'illustration rare': 'Illustration Rare',
  'rare holo ex': 'Rare Holo EX',
  'holo rare v': 'Rare Holo V',
  'holo rare vmax': 'Rare Holo VMAX',
  'holo rare vstar': 'Rare Holo VSTAR',
}
const canonRarity = (r) => RARITY_ALIASES[r.toLowerCase()] ?? r

const decode = (s) =>
  s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"')
   .replace(/&lt;/g, '<').replace(/&gt;/g, '>')

function parseRows(html) {
  const rows = html.match(/<a [^>]*class="group\/list-item[\s\S]*?<\/a>/g) ?? []
  return rows.map((row) => {
    const href = row.match(/href="\/pokemon\/cards\/([^/]+)\/([^"]+?)\?variant=([A-Za-z0-9_-]+)"/)
    const text = decode(row.replace(/<[^>]+>/g, '|')).replace(/\s+/g, ' ').replace(/\|[ |]*/g, '|')
    const parts = text.split('|').filter(Boolean)
    const rawRarity = parts[parts.indexOf('Rarity') + 1]
    // Basic Energy cards (and a few others) have no rarity on the page, shown as a dash.
    const rarity = canonRarity(rawRarity === '—' ? (/ Energy$/.test(parts[0] ?? '') ? 'Energy' : 'Unrated') : rawRarity)
    // A few promos show a blank number on the page; their id still carries one (e.g. mep-1000).
    const number = parts[1]?.replace('#', '') || href?.[2].split('-').pop()
    if (!href || !number || !rarity) throw new Error(`Could not parse row: ${text.slice(0, 120)}`)
    const id = href[2]
    return {
      id,
      number,
      name: parts[0],
      rarity,
      variant: href[3],
      images: imageUrls(id),
    }
  })
}

// The set page lists up to 250 cards at a time; larger sets continue on ?page=2, 3 ...
// Keep reading until a page adds nothing new (or the set's total is reached).
const cards = []
const seen = new Set()
let setPageMissing = false
for (let page = 1; page <= 20; page++) {
  const url = `https://scrydex.com/pokemon/expansions/${slug}/${setId}${page > 1 ? `?page=${page}` : ''}`
  const res = await fetch(url, { headers: { 'User-Agent': 'pokemon-tcg-personal-project' } })
  if (res.status === 404 && page === 1) { setPageMissing = true; break }
  if (!res.ok) throw new Error(`Set page ${page} returned ${res.status}`)
  const fresh = parseRows(await res.text()).filter((c) => !seen.has(c.id))
  if (fresh.length === 0) break
  for (const c of fresh) { seen.add(c.id); cards.push(c) }
  if (meta.total && cards.length >= meta.total) break
}

// Some set pages are broken on the site (Deoxys, ex8, returns 404) while the card pages still work.
// Rebuild the set from card pages, numbered 1, 2, 3 ... until one is missing. Slower, so only a fallback.
// The card page's title is "Name #number - Set"; its rarity follows a "Rarity" label.
if (setPageMissing) {
  console.warn(`Note: the set page for ${setId} is missing on the site; reading ${setId}-1, -2, ... from the card pages`)
  for (let n = 1; n <= 1000; n++) {
    const id = `${setId}-${n}`
    const res = await fetch(`https://scrydex.com/pokemon/cards/card/${id}`, { headers: { 'User-Agent': 'pokemon-tcg-personal-project' } })
    if (res.status === 404) break
    if (!res.ok) throw new Error(`Card page ${id} returned ${res.status}`)
    const html = await res.text()
    const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '')
    const name = title.match(/^(.*?) #[^ ]+ - /)?.[1]
    const text = decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '|')).replace(/\s+/g, ' ').replace(/\|[ |]*/g, '|')
    const rawRarity = text.match(/\|Rarity\|([^|]+)\|rarity\|/)?.[1]
    if (!name || !rawRarity) throw new Error(`Could not read card page ${id}`)
    const rarity = canonRarity(rawRarity === '—' ? (/ Energy$/.test(name) ? 'Energy' : 'Unrated') : rawRarity)
    const variant = html.match(/data-variant-name="([^"]*)"/)?.[1] ?? 'normal'
    cards.push({ id, number: String(n), name, rarity, variant, images: imageUrls(id) })
    await new Promise((r) => setTimeout(r, 120))
  }
  // The total is only known now; the facts file leaves it empty for such sets.
  if (!meta.total) meta.total = cards.length
}

// Checks: the count matches the set's total, ids are unique, and the numbered cards run 1..N
// with no gaps. Some sets also have lettered cards (e.g. me55-R), so ids need not all be numbers.
const ids = new Set(cards.map((c) => c.id))
const problems = []
if (cards.length !== meta.total) problems.push(`expected ${meta.total} cards, parsed ${cards.length}`)
if (ids.size !== cards.length) problems.push('duplicate ids')
const numbered = cards.map((c) => c.id.slice(setId.length + 1)).filter((n) => /^\d+$/.test(n)).map(Number)
// Promo sets include oversized numbers (e.g. mep-1000); gaps are only checked up to the set's total.
const max = Math.max(0, ...numbered.filter((n) => n <= meta.total))
// Numbering gaps are only an error when the count is also off; promo sets legitimately skip numbers.
const gaps = []
for (let n = 1; n <= max; n++) if (!ids.has(`${setId}-${n}`)) gaps.push(`${setId}-${n}`)
if (gaps.length && cards.length !== meta.total) problems.push(`missing ${gaps.join(', ')}`)
if (gaps.length && !problems.length) console.warn(`Note: numbering skips ${gaps.join(', ')} (count still matches the set total)`)
if (problems.length) {
  console.error('Problems:\n- ' + problems.join('\n- '))
  process.exit(1)
}

await writeFile(`data/sets/${setId}.json`, JSON.stringify({ ...meta, cards }, null, 2) + '\n')
await buildIndex()
const byRarity = {}
for (const c of cards) byRarity[c.rarity] = (byRarity[c.rarity] ?? 0) + 1
console.log(`${setId}: ${cards.length} cards OK`, byRarity)
