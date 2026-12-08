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
              className="panel group relative flex h-full flex-col gap-4 overflow-hidden p-5 transition duration-200 hover:-translate-y-1.5 hover:border-accent hover:shadow-[0_22px_40px_-20px_var(--color-accent)] focus-visible:-translate-y-1.5 focus-visible:border-accent motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <div className="relative h-28 overflow-hidden rounded-xl bg-raised p-3 transition-colors duration-200 group-hover:bg-[#232a47]">
                <img src={s.logo} alt="" className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110 group-focus-visible:scale-110 motion-reduce:transform-none" loading="lazy" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">{s.name}</h2>
                <p className="text-sm text-muted">
                  {s.series} · {s.total} cards
                </p>
              </div>
              <span className="btn-primary mt-auto transition group-hover:brightness-110">Open a pack</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
