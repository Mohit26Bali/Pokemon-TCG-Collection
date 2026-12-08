import { useState } from 'react'
import { PageHeader } from '../components/PageHeader'
import { resetCollection } from '../db'
import { setEffects, useEffectsSetting } from '../hooks/useEffectsSetting'

export function SettingsPage() {
  const effects = useEffectsSetting()
  const [confirming, setConfirming] = useState(false)
  const [done, setDone] = useState(false)

  return (
    <>
      <PageHeader title="Settings" />
      <div className="flex max-w-2xl flex-col gap-4">
        <section className="panel p-5">
          <h2 className="mb-1 font-semibold">Reveal effects</h2>
          <p className="mb-3 text-sm text-muted">Glows, shimmers and bursts for rare cards. They stay off if your system asks for reduced motion.</p>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input type="checkbox" className="size-5 accent-[var(--color-accent)]" checked={effects} onChange={(e) => setEffects(e.target.checked)} /> Play rarity effects
          </label>
        </section>
        <section className="panel p-5">
          <h2 className="mb-1 font-semibold">Reset collection</h2>
          <p className="mb-3 text-sm text-muted">Removes your pulled cards, binders and pack history from this browser. This can’t be undone.</p>
          {!confirming ? (
            <button className="btn-quiet" onClick={() => { setConfirming(true); setDone(false) }}>Reset collection</button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <button className="btn-primary" onClick={async () => { await resetCollection(); setConfirming(false); setDone(true) }}>Yes, delete everything</button>
              <button className="btn-quiet" onClick={() => setConfirming(false)}>Cancel</button>
            </div>
          )}
          {done && <p role="status" className="mt-3 text-sm text-r-double">Collection cleared.</p>}
        </section>
      </div>
    </>
  )
}
