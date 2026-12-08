import { PageHeader } from '../components/PageHeader'

export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <div className="flex max-w-2xl flex-col gap-4">
        <section className="panel p-5">
          <h2 className="mb-1 font-semibold">Reveal effects</h2>
          <p className="mb-3 text-sm text-muted">Rarity effects follow your system's reduce-motion setting.</p>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" className="size-5 accent-[var(--color-accent)]" defaultChecked /> Play rarity effects
          </label>
        </section>
        <section className="panel p-5">
          <h2 className="mb-1 font-semibold">Reset collection</h2>
          <p className="mb-3 text-sm text-muted">Removes your pulled cards, binders and stats from this browser.</p>
          <button className="btn-quiet" disabled>Reset collection</button>
        </section>
      </div>
    </>
  )
}
