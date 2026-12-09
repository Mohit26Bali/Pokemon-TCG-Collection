import { useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { PiArrowLeft, PiPackageFill } from 'react-icons/pi'
import { savePack } from '../db'
import { getChildren, getSetInfo, usePackPool, type Card } from '../lib/sets'
import { generatePack } from '../lib/packs'
import { createRng, randomSeed } from '../lib/rng'
import { preloadImages } from '../lib/preload'
import { rarityStyle } from '../lib/rarity'
import { RarityBadge } from '../components/RarityBadge'
import { RevealCard } from '../components/RevealCard'
import { Tilt } from '../components/Tilt'
import { useEffectsSetting } from '../hooks/useEffectsSetting'

type Phase = 'idle' | 'loading' | 'revealing' | 'done'

export function OpenPackPage() {
  const { setId } = useParams()
  const info = getSetInfo(setId)
  const { data: set, error: loadFailed } = usePackPool(info?.id)
  const effects = useEffectsSetting()
  const [params] = useSearchParams()

  const [phase, setPhase] = useState<Phase>('idle')
  const [progress, setProgress] = useState(0)
  const [pack, setPack] = useState<Card[]>([])
  const [fresh, setFresh] = useState<Set<string>>(new Set())
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [error, setError] = useState('')
  const busy = useRef(false)

  if (!info) {
    return (
      <div className="panel p-8 text-center">
        <p className="mb-4">That set isn't available.</p>
        <Link to="/packs" className="btn-primary">Back to packs</Link>
      </div>
    )
  }

  async function open() {
    if (!set || busy.current) return
    busy.current = true
    setError('')
    setProgress(0)
    setPhase('loading')
    // A fixed seed can be passed in development to reproduce a pack.
    const seedParam = import.meta.env.DEV ? Number(params.get('seed')) : 0
    const cards = generatePack(set, createRng(seedParam || randomSeed()))
    try {
      // Every card image is ready before the first flip; a card that can't load is retryable on its own.
      await preloadImages(cards.map((c) => c.images.medium), (done, total) => setProgress(done / total))
      setFresh(await savePack(set.id, cards.map((c) => c.id)))
      setPack(cards)
      setIndex(0)
      setFlipped(false)
      setPhase('revealing')
    } catch {
      setError('Something went wrong opening that pack. Please try again.')
      setPhase('idle')
    } finally {
      busy.current = false
    }
  }

  function tap() {
    if (!flipped) return setFlipped(true)
    if (index + 1 < pack.length) {
      setIndex(index + 1)
      setFlipped(false)
    } else setPhase('done')
  }

  const current = pack[index]

  return (
    <>
      <Link to="/packs" className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm text-muted hover:text-text">
        <PiArrowLeft aria-hidden /> All packs
      </Link>

      <section aria-label="Pack stage" className="panel relative grid min-h-[34rem] place-items-center overflow-hidden px-4 py-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--color-accent)_12%,transparent),transparent_65%)]" />

        {phase === 'idle' && (
          <div className="relative flex flex-col items-center gap-6 text-center">
            <div className="grid h-72 w-52 place-items-center rounded-2xl border border-line bg-raised shadow-card">
              <PiPackageFill className="text-6xl text-accent" aria-hidden />
            </div>
            <div>
              <h1 className="text-2xl font-bold">{info.name}</h1>
              <p className="text-sm text-muted">{info.series} · 5 cards</p>
              {getChildren(info.id).length > 0 && (
                <p className="mt-1 text-sm text-muted">Can include cards from the {getChildren(info.id).map((c) => c.name).join(' and the ')}</p>
              )}
            </div>
            {(error || loadFailed) && (
              <p role="alert" className="text-sm text-r-mega">{error || 'Could not load this set. Check your connection and reload.'}</p>
            )}
            <button type="button" className="btn-primary" onClick={open} disabled={!set}>
              {set ? 'Open pack' : loadFailed ? 'Unavailable' : 'Loading set…'}
            </button>
          </div>
        )}

        {phase === 'loading' && (
          <div className="relative flex w-full max-w-xs flex-col items-center gap-4 text-center" aria-live="polite">
            <h1 className="text-xl font-bold">Opening your pack…</h1>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-raised"
              role="progressbar"
              aria-label="Loading card art"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress * 100)}
            >
              <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${progress * 100}%` }} />
            </div>
            <p className="text-sm text-muted">Loading card art</p>
          </div>
        )}

        {phase === 'revealing' && current && (
          <div className="relative flex flex-col items-center gap-5">
            <RevealCard key={current.id} card={current} revealed={flipped} effects={effects} onTap={tap} />
            <div className="flex min-h-14 flex-col items-center gap-1 text-center" aria-live="polite">
              {flipped ? (
                <>
                  <p className="text-lg font-semibold">{current.name}</p>
                  <div className="flex items-center gap-2">
                    <RarityBadge rarity={current.rarity} />
                    {fresh.has(current.id) && <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-ink">NEW</span>}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted">Card {index + 1} of {pack.length}</p>
              )}
            </div>
            <div className="flex gap-3">
              <button type="button" className="btn-primary" onClick={tap}>
                {!flipped ? 'Reveal' : index + 1 < pack.length ? 'Next card' : 'See summary'}
              </button>
              <button type="button" className="btn-quiet" onClick={() => setPhase('done')}>Skip to summary</button>
            </div>
          </div>
        )}

        {phase === 'done' && (
          <div className="relative flex w-full max-w-4xl flex-col items-center gap-6">
            <h1 className="text-2xl font-bold">Your pull</h1>
            <ul className="grid w-full grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
              {pack.map((c) => (
                <li key={c.id} className="flex flex-col items-center gap-2">
                  <Tilt className="aspect-[63/88] w-full overflow-hidden rounded-xl border-2 bg-raised" style={{ borderColor: rarityStyle(c.rarity).tier ? rarityStyle(c.rarity).color : 'var(--color-line)' }}>
                    <img src={c.images.medium} alt={c.name} className="h-full w-full object-cover" />
                    {fresh.has(c.id) && <span className="absolute right-1.5 top-1.5 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-ink">NEW</span>}
                  </Tilt>
                  <p className="max-w-full truncate text-xs">{c.name}</p>
                  <RarityBadge rarity={c.rarity} />
                </li>
              ))}
            </ul>
            <div className="flex gap-3">
              <button type="button" className="btn-primary" onClick={() => setPhase('idle')}>Open another</button>
              <Link to="/collection" className="btn-quiet">View collection</Link>
            </div>
          </div>
        )}
      </section>
    </>
  )
}
