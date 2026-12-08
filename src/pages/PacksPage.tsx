import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { sets } from '../lib/sets'

export function PacksPage() {
  return (
    <>
      <PageHeader title="Choose a pack" intro="Pick a set and open a booster. Cards you pull go straight into your collection." />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {sets.map((s) => (
          <li key={s.id}>
            <Link
              to={`/open/${s.id}`}
              className="panel group flex h-full flex-col gap-4 p-5 transition-colors hover:border-accent"
            >
              <div className="grid h-28 place-items-center rounded-xl bg-raised p-4">
                <img src={s.logo} alt="" className="max-h-full max-w-full object-contain" loading="lazy" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">{s.name}</h2>
                <p className="text-sm text-muted">
                  {s.series} · {s.total} cards
                </p>
              </div>
              <span className="btn-primary mt-auto">Open a pack</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
