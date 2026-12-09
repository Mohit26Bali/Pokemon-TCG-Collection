import { useLiveQuery } from 'dexie-react-hooks'
import { PageHeader } from '../components/PageHeader'
import { db } from '../db'
import { rarityStyle } from '../lib/rarity'
import { familyOf, familyTotal, loadCards, sets } from '../lib/sets'

export function StatsPage() {
  const data = useLiveQuery(async () => {
    const [owned, packs] = await Promise.all([db.collection.toArray(), db.packs.count()])
    // Only the sets you actually own cards from are loaded.
    const cards = await loadCards(owned.map((o) => o.cardId))
    const tier = (id: string) => rarityStyle(cards.get(id)?.rarity ?? '').tier
    const best = owned.reduce<string | undefined>((b, o) => (!b || tier(o.cardId) > tier(b) ? o.cardId : b), undefined)
    return {
      packs,
      total: owned.reduce((n, o) => n + o.count, 0),
      unique: owned.length,
      best: best ? (cards.get(best)?.name ?? '—') : '—',
      perSet: new Map(sets.map((s) => [s.id, owned.filter((o) => familyOf(s.id).some((f) => f.id === o.setId)).length])),
    }
  }, [])

  const tiles = [
    ['Packs opened', data?.packs],
    ['Cards owned', data?.total],
    ['Unique cards', data?.unique],
    ['Best pull', data?.best],
  ] as const

  return (
    <>
      <PageHeader title="Statistics" intro="How your collection is growing." />
      <ul className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map(([label, value]) => (
          <li key={label} className="panel p-5">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 truncate font-display text-3xl font-bold">{value ?? '—'}</p>
          </li>
        ))}
      </ul>
      <section className="panel p-5">
        <h2 className="mb-4 text-lg font-semibold">Set completion</h2>
        <ul className="flex flex-col gap-4">
          {sets.map((s) => {
            const have = data?.perSet.get(s.id) ?? 0
            return (
              <li key={s.id}>
                <div className="mb-1 flex justify-between text-sm"><span>{s.name}</span><span className="text-muted">{have} / {familyTotal(s.id)}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-raised" role="progressbar" aria-label={`${s.name} completion`} aria-valuemin={0} aria-valuemax={familyTotal(s.id)} aria-valuenow={have}>
                  <div className="h-full rounded-full bg-accent" style={{ width: `${(have / familyTotal(s.id)) * 100}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
