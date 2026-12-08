import { useMemo, useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { CardTile } from '../components/CardTile'
import { RARITY_ORDER } from '../lib/rarity'
import { sets, useSet } from '../lib/sets'
import { useOwned } from '../hooks/useOwned'

export function CollectionPage() {
  const [setId, setSetId] = useState(sets[0]?.id ?? '')
  const [query, setQuery] = useState('')
  const [rarity, setRarity] = useState('')
  const info = sets.find((s) => s.id === setId)
  const { data: set, loading, error } = useSet(setId)
  const owned = useOwned()
  const [onlyOwned, setOnlyOwned] = useState(false)

  const cards = useMemo(
    () =>
      (set?.cards ?? []).filter(
        (c) => (!rarity || c.rarity === rarity) && (!onlyOwned || owned?.has(c.id)) && c.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [set, query, rarity, onlyOwned, owned],
  )

  return (
    <>
      <PageHeader title="Collection" intro="Every card in a set. Cards you haven't pulled yet appear dimmed." />

      <div className="mb-6 flex flex-wrap gap-3">
        <label className="flex flex-col gap-1 text-xs text-muted">
          Set
          <select className="field" value={setId} onChange={(e) => { setSetId(e.target.value); setRarity('') }}>
            {[...new Set(sets.map((s) => s.series))].map((series) => (
              <optgroup key={series} label={series}>
                {sets.filter((s) => s.series === series).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          Rarity
          <select className="field" value={rarity} onChange={(e) => setRarity(e.target.value)}>
            <option value="">All rarities</option>
            {RARITY_ORDER.filter((r) => set?.cards.some((c) => c.rarity === r)).map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-xs text-muted">
          Search
          <input className="field" type="search" placeholder="Card name" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          {info ? [...(owned?.keys() ?? [])].filter((id) => id.startsWith(`${info.id}-`)).length : 0} of {info?.total ?? 0} collected{set ? ` · showing ${cards.length}` : ''}
        </p>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="size-5 accent-[var(--color-accent)]" checked={onlyOwned} onChange={(e) => setOnlyOwned(e.target.checked)} /> Owned only
        </label>
      </div>
      {loading && <p className="py-8 text-center text-sm text-muted">Loading cards…</p>}
      {error && <p role="alert" className="py-8 text-center text-sm text-r-mega">Could not load this set. Check your connection and reload.</p>}
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {cards.map((c) => (
          <li key={c.id}>
            <div className="relative">
              <CardTile card={c} owned={owned?.has(c.id) ?? false} />
              {(owned?.get(c.id) ?? 0) > 1 && <span className="absolute right-1.5 top-1.5 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-ink">×{owned?.get(c.id)}</span>}
            </div>
            <p className="mt-2 truncate text-xs text-muted">#{c.number} {c.name}</p>
          </li>
        ))}
      </ul>
    </>
  )
}
