import { PageHeader } from '../components/PageHeader'
import { sets } from '../lib/sets'

const TILES = ['Packs opened', 'Cards owned', 'Unique cards', 'Best pull']

export function StatsPage() {
  return (
    <>
      <PageHeader title="Statistics" intro="How your collection is growing." />
      <ul className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {TILES.map((t) => (
          <li key={t} className="panel p-5">
            <p className="text-sm text-muted">{t}</p>
            <p className="mt-1 font-display text-3xl font-bold">—</p>
          </li>
        ))}
      </ul>
      <section className="panel p-5">
        <h2 className="mb-4 text-lg font-semibold">Set completion</h2>
        <ul className="flex flex-col gap-4">
          {sets.map((s) => (
            <li key={s.id}>
              <div className="mb-1 flex justify-between text-sm"><span>{s.name}</span><span className="text-muted">0 / {s.total}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-raised" role="progressbar" aria-label={`${s.name} completion`} aria-valuemin={0} aria-valuemax={s.total} aria-valuenow={0}>
                <div className="h-full w-0 rounded-full bg-accent" />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
