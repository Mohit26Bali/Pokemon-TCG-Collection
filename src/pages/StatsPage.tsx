import { useLiveQuery } from 'dexie-react-hooks'
import { PageHeader } from '../components/PageHeader'
import { db } from '../db'
import { rarityStyle } from '../lib/rarity'
import { sets } from '../lib/sets'

export function StatsPage() {
  const data = useLiveQuery(async () => {
    const [owned, packs] = await Promise.all([db.collection.toArray(), db.packs.count()])
    const rarityOf = new Map(sets.flatMap((s) => s.cards.map((c) => [c.id, c.rarity] as const)))
    const best = owned.reduce<string | undefined>(
      (b, o) => (!b || rarityStyle(rarityOf.get(o.cardId) ?? '').tier > rarityStyle(rarityOf.get(b) ?? '').tier ? o.cardId : b),
      undefined,
    )
    return {
      packs,
      total: owned.reduce((n, o) => n + o.count, 0),
      unique: owned.length,
      best: best ? (sets.flatMap((s) => s.cards).find((c) => c.id === best)?.name ?? '—') : '—',
      perSet: new Map(sets.map((s) => [s.id, owned.filter((o) => o.setId === s.id).length])),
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
                <div className="mb-1 flex justify-between text-sm"><span>{s.name}</span><span className="text-muted">{have} / {s.total}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-raised" role="progressbar" aria-label={`${s.name} completion`} aria-valuemin={0} aria-valuemax={s.total} aria-valuenow={have}>
                  <div className="h-full rounded-full bg-accent" style={{ width: `${(have / s.total) * 100}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
