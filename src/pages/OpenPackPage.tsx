import { Link, useParams } from 'react-router-dom'
import { PiArrowLeft, PiPackageFill } from 'react-icons/pi'
import { getSet } from '../lib/sets'
import { RarityBadge } from '../components/RarityBadge'
import { RARITY_ORDER } from '../lib/rarity'

export function OpenPackPage() {
  const { setId } = useParams()
  const set = getSet(setId)

  if (!set) {
    return (
      <div className="panel p-8 text-center">
        <p className="mb-4">That set isn't available.</p>
        <Link to="/" className="btn-primary">Back to packs</Link>
      </div>
    )
  }

  return (
    <>
      <Link to="/" className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-text">
        <PiArrowLeft aria-hidden /> All packs
      </Link>
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        {/* Stage: where the pack and the card reveals will happen. */}
        <section aria-label="Pack stage" className="panel relative grid min-h-[32rem] place-items-center overflow-hidden p-6">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgb(245_184_61/0.10),transparent_65%)]" />
          <div className="relative flex flex-col items-center gap-6 text-center">
            <div className="grid h-72 w-52 place-items-center rounded-2xl border border-line bg-raised shadow-card">
              <PiPackageFill className="text-6xl text-accent" aria-hidden />
            </div>
            <div>
              <h1 className="text-2xl font-bold">{set.name}</h1>
              <p className="text-sm text-muted">{set.series}</p>
            </div>
            <button type="button" className="btn-primary" disabled>
              Open pack
            </button>
            <p className="text-xs text-muted">Pack opening comes next.</p>
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          <div className="panel p-5">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">This set</h2>
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-muted">Cards</dt><dd>{set.total}</dd>
              <dt className="text-muted">Printed</dt><dd>{set.printed_total}</dd>
              <dt className="text-muted">Released</dt><dd>{set.release_date}</dd>
            </dl>
          </div>
          <div className="panel p-5">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Rarities</h2>
            <ul className="flex flex-col gap-2">
              {RARITY_ORDER.map((r) => (
                <li key={r} className="flex items-center justify-between text-sm">
                  <RarityBadge rarity={r} />
                  <span className="text-muted">{set.cards.filter((c) => c.rarity === r).length}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  )
}
