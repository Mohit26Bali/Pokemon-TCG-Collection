import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { sets, type SetInfo } from '../lib/sets'

/** Groups sets by series, the most recently started series first, and newest set first inside each. */
function bySeries(list: SetInfo[]): [string, SetInfo[]][] {
  const groups = new Map<string, SetInfo[]>()
  for (const s of list) groups.set(s.series, [...(groups.get(s.series) ?? []), s])
  const started = (sets: SetInfo[]) => sets.reduce((min, s) => (s.release_date < min ? s.release_date : min), '9999')
  return [...groups.entries()].sort((a, b) => started(b[1]).localeCompare(started(a[1])))
}

export function PacksPage() {
  return (
    <>
      <PageHeader title="Choose a pack" intro="Pick a set to open a booster. Cards you pull go straight into your collection." />
      <div className="flex flex-col gap-12">
        {bySeries(sets).map(([series, list]) => (
          <section key={series} aria-labelledby={`series-${series}`}>
            <h2 id={`series-${series}`} className="mb-4 text-xl font-bold uppercase tracking-wide">
              {series}
            </h2>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {list.map((s) => (
                <li key={s.id}>
                  <Link
                    to={`/open/${s.id}`}
                    className="group flex h-full flex-col items-center gap-3 rounded-lg border-2 border-transparent p-4 text-center transition-colors hover:border-accent hover:bg-tile focus-visible:border-accent focus-visible:bg-tile"
                  >
                    <span className="grid h-24 w-full place-items-center">
                      <img
                        src={s.logo}
                        alt=""
                        loading="lazy"
                        className="max-h-24 max-w-full object-contain transition-transform duration-200 group-hover:scale-105 motion-reduce:transform-none"
                      />
                    </span>
                    <span className="flex min-h-11 flex-col items-center justify-start text-sm leading-snug">
                      <span>{s.name}</span>
                      <span className="text-muted">{s.release_date}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
