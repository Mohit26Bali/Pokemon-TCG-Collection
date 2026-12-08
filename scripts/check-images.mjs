// Usage: node scripts/check-images.mjs <setId>
// Confirms every card in data/sets/<setId>.json has a real image, not the host's placeholder.
// The host answers 200 for any id, so the check compares each file with the placeholder's hash.
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const setId = process.argv[2]
if (!setId) throw new Error('Usage: node scripts/check-images.mjs <setId>')
const set = JSON.parse(await readFile(`data/sets/${setId}.json`, 'utf8'))

// Retries transient network failures so one dropped connection doesn't abort a long check.
const hash = async (url) => {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(20000) })
      if (!res.ok) return `HTTP ${res.status}`
      return createHash('md5').update(Buffer.from(await res.arrayBuffer())).digest('hex')
    } catch (e) {
      if (attempt >= 3) return `network error (${e.cause?.code ?? e.message})`
      await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)))
    }
  }
}
const placeholder = await hash('https://images.scrydex.com/pokemon/not-a-real-card-0/small')

const bad = []
const queue = [...set.cards]
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const c = queue.shift()
      const h = await hash(c.images.small)
      if (h === placeholder || h.startsWith('HTTP') || h.startsWith('network')) bad.push(`${c.id} ${c.name} (${h === placeholder ? 'placeholder' : h})`)
    }
  }),
)
console.log(`${setId}: ${set.cards.length - bad.length}/${set.cards.length} real images`)
if (bad.length) { console.log(bad.join('\n')); process.exit(1) }
