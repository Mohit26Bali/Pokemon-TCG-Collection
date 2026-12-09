// Adds sets from just their ids: reads the public expansions index and each set page
// (name, series, release date, card count), writes data/meta/<id>.json, then runs the
// parser and the image check.
//
//   node scripts/add-set.mjs --list                 sets on the site that are not in data/sets yet, by series
//   node scripts/add-set.mjs ex16 ex15              add these sets
//   node scripts/add-set.mjs --series "EX"          add every missing set listed under that series
//   node scripts/add-set.mjs --no-pack mcd24 np     add these sets as data only (not offered as packs)
// A gallery or vault that comes out of a main set's packs needs `"parent": "<main set id>"` in its facts file.
//
// Be polite: requests run one at a time with a short pause.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readdir, writeFile } from 'node:fs/promises'

const UA = { 'User-Agent': 'pokemon-tcg-personal-project' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"')

async function get(url) {
  const res = await fetch(url, { headers: UA })
  if (!res.ok) throw new Error(`${url} returned ${res.status}`)
  return res.text()
}

/** Every set on the index, with the series heading it sits under. */
async function readIndex() {
  const html = await get('https://scrydex.com/pokemon/expansions')
  const start = html.indexOf('Pokémon TCG</h') >= 0 ? html.indexOf('Pokémon TCG</h') : html.search(/<h[1-4][^>]*>\s*Pok.{1,3}mon TCG/)
  const body = html.slice(Math.max(start, 0))
  const marks = [...body.matchAll(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/g)].map((m) => ({ at: m.index, name: decode(m[1].replace(/<[^>]+>/g, '').trim()) }))
  const sets = []
  for (const m of body.matchAll(/<a [^>]*data-name="([^"]*)"[^>]*href="\/pokemon\/expansions\/([^/"]+)\/([^"?/]+)"[\s\S]*?<span>([^<]*)<\/span><span>([^<]*)<\/span>/g)) {
    const heading = [...marks].reverse().find((h) => h.at < m.index)
    sets.push({ name: decode(m[1]), slug: m[2], id: m[3], date: m[5].trim(), series: heading?.name ?? '' })
  }
  return sets
}

const have = new Set((await readdir('data/sets')).map((f) => f.replace('.json', '')))
const args = process.argv.slice(2)
const index = await readIndex()

if (args[0] === '--list' || args.length === 0) {
  const bySeries = new Map()
  for (const s of index.filter((s) => !have.has(s.id))) bySeries.set(s.series, [...(bySeries.get(s.series) ?? []), s])
  for (const [series, list] of bySeries) console.log(`\n${series} (${list.length})\n  ${list.map((s) => s.id).join(' ')}`)
  console.log(`\n${index.length} sets on the site, ${index.filter((s) => have.has(s.id)).length} already added.`)
  process.exit(0)
}

const noPack = args[0] === '--no-pack'
if (noPack) args.shift()

let wanted
if (args[0] === '--series') {
  wanted = index.filter((s) => s.series.toLowerCase() === (args[1] ?? '').toLowerCase() && !have.has(s.id))
  if (!wanted.length) throw new Error(`No missing sets under series "${args[1]}". Try --list.`)
} else {
  wanted = args.map((id) => {
    const s = index.find((x) => x.id === id)
    if (!s) throw new Error(`"${id}" is not on the expansions index. Try --list.`)
    return s
  })
}

const failed = []
for (const s of wanted) {
  try {
    // A few set pages are broken on the site (404); then series comes from the index and the
    // total is counted later from the card pages.
    const pageRes = await fetch(`https://scrydex.com/pokemon/expansions/${s.slug}/${s.id}`, { headers: UA })
    let series = s.series
    let total = null
    if (pageRes.ok) {
      const page = await pageRes.text()
      const text = decode(page.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '|')).replace(/\s+/g, ' ').replace(/\|[ |]*/g, '|')
      const head = text.match(new RegExp(String.raw`\|${s.id}\|[^|]*\|([^|]+)\|[^|]*\|([\d,]+) cards`))
      if (!head) throw new Error('could not read the set header (series and card count)')
      series = decode(head[1].trim())
      total = Number(head[2].replace(/,/g, ''))
    } else if (pageRes.status !== 404) {
      throw new Error(`set page returned ${pageRes.status}`)
    }
    const meta = {
      id: s.id,
      name: s.name,
      series,
      total,
      language: 'English',
      language_code: 'EN',
      release_date: s.date,
      is_online_only: false,
      logo: `https://images.scrydex.com/pokemon/${s.id}-logo/logo`,
      symbol: `https://images.scrydex.com/pokemon/${s.id}-symbol/symbol`,
      // Promos, trainer kits and starter sets are not boosters. Galleries and vaults are worth a look by hand.
      ...(noPack || /promo|trainer kit|starter set|^POP Series/i.test(s.name) ? { packable: false } : {}),
    }
    await writeFile(`data/meta/${s.id}.json`, JSON.stringify(meta, null, 2) + '\n')
    const parsed = spawnSync('node', ['scripts/parse-set.mjs', s.id, s.slug], { encoding: 'utf8' })
    if (parsed.status !== 0) throw new Error((parsed.stderr || parsed.stdout).trim().split('\n').slice(0, 4).join(' | '))
    const checked = spawnSync('node', ['scripts/check-images.mjs', s.id], { encoding: 'utf8' })
    console.log(`${checked.status === 0 ? 'OK  ' : 'WARN'} ${s.id} ${s.name}: ${(parsed.stdout.match(/\d+ cards OK/) ?? ['?'])[0]} |${checked.stdout.split('\n')[0]}`)
    if (checked.status !== 0) failed.push(`${s.id}: images — ${checked.stdout.trim().split('\n').slice(1, 4).join('; ')}`)
  } catch (e) {
    console.log(`FAIL ${s.id} ${s.name}: ${e.message}`, process.env.DEBUG ? e.stack : '')
    failed.push(`${s.id}: ${e.message}`)
  }
  await sleep(400)
}
if (failed.length) { console.log('\nNeeds attention:\n- ' + failed.join('\n- ')); process.exit(1) }
