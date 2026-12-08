import { useMemo, useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { CardTile } from '../components/CardTile'
import { RARITY_ORDER } from '../lib/rarity'
import { sets } from '../lib/sets'

export function CollectionPage() {
  const [setId, setSetId] = useState(sets[0]?.id ?? '')
  const [query, setQuery] = useState('')
  const [rarity, setRarity] = useState('')
  const set = sets.find((s) => s.id === setId)

  const cards = useMemo(
    () =>
      (set?.cards ?? []).filter(
        (c) => (!rarity || c.rarity === rarity) && c.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [set, query, rarity],
  )

  return (
    <>
      <PageHeader title="Collection" intro="Every card in a set. Cards you haven't pulled yet appear dimmed." />

      <div className="mb-6 flex flex-wrap gap-3">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Set
          <select className="field" value={setId} onChange={(e) => setSetId(e.target.value)}>
            {sets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Rarity
          <select className="field" value={rarity} onChange={(e) => setRarity(e.target.value)}>
            <option value="">All rarities</option>
            {RARITY_ORDER.map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-xs text-muted">
          Search
          <input className="field" type="search" placeholder="Card name" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      <p className="mb-4 text-sm text-muted" aria-live="polite">{cards.length} cards</p>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {cards.map((c) => (
          <li key={c.id}>
            <CardTile card={c} owned={false} />
            <p className="mt-2 truncate text-xs text-muted">#{c.number} {c.name}</p>
          </li>
        ))}
      </ul>
    </>
  )
}
