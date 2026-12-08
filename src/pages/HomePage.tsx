import { Fragment, useState, type CSSProperties, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { PiBooksFill, PiPackageFill, PiSquaresFourFill } from 'react-icons/pi'
import { RARITY_ORDER, rarityStyle } from '../lib/rarity'
import { sets } from '../lib/sets'
import { useCountUp } from '../hooks/useCountUp'
import { useReveal } from '../hooks/useReveal'

const IMG = 'https://images.scrydex.com/pokemon'

/** Showcase cards for the hero: a chase card from different eras, fanned out. */
const FAN = [
  { id: 'swsh7-214', rarity: 'Rare Rainbow', x: -17, y: 1.6, r: -14, z: 1, depth: 10, delay: 0.55 },
  { id: 'base1-4', rarity: 'Rare Holo', x: -8.6, y: -0.8, r: -7, z: 2, depth: 18, delay: 0.7 },
  { id: 'me6-141', rarity: 'Mega Hyper Rare', x: 0, y: -2.4, r: 0, z: 5, depth: 30, delay: 0.85 },
  { id: 'me6-136', rarity: 'Special Illustration Rare', x: 8.6, y: -0.8, r: 7, z: 3, depth: 18, delay: 1 },
  { id: 'sv3pt5-199', rarity: 'Special Illustration Rare', x: 17, y: 1.6, r: 14, z: 1, depth: 10, delay: 1.15 },
]

const SPARKLES = [
  ['8%', '18%', 0], ['18%', '62%', 0.8], ['30%', '10%', 1.6], ['44%', '78%', 0.4], ['58%', '6%', 2.1],
  ['70%', '70%', 1.2], ['82%', '20%', 0.2], ['92%', '55%', 1.9], ['12%', '86%', 2.6], ['86%', '88%', 1],
] as const

const LOGO_SETS = ['me6', 'me55', 'sv3pt5', 'sv8pt5', 'swsh7', 'swsh12', 'sm115', 'xy12', 'bw11', 'hgss1', 'base1', 'neo1', 'ecard3', 'ex8', 'gym1', 'dp1']

const SHOWCASE = ['Common', 'Rare Holo', 'Double Rare', 'Rare Holo V', 'Illustration Rare', 'Rare Holo VMAX', 'Special Illustration Rare', 'Hyper Rare', 'Mega Hyper Rare', 'RGB Rare']

const STEPS = [
  { icon: PiSquaresFourFill, title: 'Pick a set', text: `Choose from ${sets.length} real booster sets, from 1999's Base Set to today's newest.` },
  { icon: PiPackageFill, title: 'Rip it open', text: 'Five cards, one at a time. Rarer pulls get bigger reveals, with glows, shimmers and bursts.' },
  { icon: PiBooksFill, title: 'Build your vault', text: 'Keep everything in your collection, track set completion and arrange favourites in binders.' },
]

function Stat({ id, value, label }: { id: string; value: number; label: string }) {
  const { ref, value: shown } = useCountUp<HTMLParagraphElement>(value)
  return (
    <div className="panel p-5 text-center" data-stat={id}>
      {/* The number animates for sighted users; screen readers get the final figure with its label. */}
      <p ref={ref} className="font-display text-4xl font-bold text-accent sm:text-5xl">
        <span aria-hidden data-shown>{shown.toLocaleString()}</span>
        <span className="sr-only">{value.toLocaleString()} </span>
      </p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  )
}

export function HomePage() {
  const revealRef = useReveal<HTMLDivElement>()
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const logos = LOGO_SETS.map((id) => sets.find((s) => s.id === id)).filter((s) => !!s)
  const totalCards = sets.reduce((n, s) => n + s.total, 0)

  function move(e: PointerEvent<HTMLElement>) {
    if (e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    setTilt({ x: ((e.clientX - r.left) / r.width - 0.5) * 2, y: ((e.clientY - r.top) / r.height - 0.5) * 2 })
  }

  return (
    <div ref={revealRef} className="flex flex-col gap-24 sm:gap-32">
      {/* Hero */}
      <section
        aria-labelledby="home-title"
        className="relative pb-4 pt-6 text-center"
        onPointerMove={move}
        onPointerLeave={() => setTilt({ x: 0, y: 0 })}
      >
        <div aria-hidden>
          <span className="orb -left-24 top-10 size-80 bg-accent" />
          <span className="orb right-0 top-40 size-96 bg-[#4f6bff]" style={{ animationDelay: '-5s' }} />
          <span className="orb bottom-0 left-1/3 size-72 bg-[#ffb02e]" style={{ animationDelay: '-9s', opacity: 0.3 }} />
          {SPARKLES.map(([x, y, d], i) => (
            <span key={i} className="sparkle" style={{ left: x, top: y, ['--d' as string]: `${d}s` } as CSSProperties} />
          ))}
        </div>

        <div className="relative mx-auto max-w-3xl">
          <p className="hero-fade mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-4 py-1.5 text-sm text-muted" style={{ ['--d' as string]: '0s' } as CSSProperties}>
            <span className="inline-block size-2 rounded-full bg-accent" aria-hidden /> Pokémon TCG pack simulator
          </p>
          <h1 id="home-title" className="text-5xl font-bold leading-[1.05] sm:text-7xl">
            {['Rip', 'open', 'packs.'].map((w, i) => (
              <Fragment key={w}>
                <span className="hero-word" style={{ ['--i' as string]: i } as CSSProperties}>{w}</span>{' '}
              </Fragment>
            ))}
            <br />
            {['Chase', 'the', 'rares.'].map((w, i) => (
              <Fragment key={w}>
                <span className="hero-word gradient-text" style={{ ['--i' as string]: i + 3 } as CSSProperties}>{w}</span>{' '}
              </Fragment>
            ))}
          </h1>
          <p className="hero-fade mx-auto mt-6 max-w-xl text-lg text-muted sm:text-xl" style={{ ['--d' as string]: '0.9s' } as CSSProperties}>
            Open booster packs from every era, watch rare cards light up the screen, and fill your own collection. No account, no cost.
          </p>
          <div className="hero-fade mt-8 flex flex-wrap items-center justify-center gap-4" style={{ ['--d' as string]: '1.1s' } as CSSProperties}>
            <Link to="/packs" className="btn-primary cta-glow min-h-12 px-8 text-lg">Open a pack</Link>
            <Link to="/collection" className="btn-quiet min-h-12 px-8 text-lg">My collection</Link>
          </div>
        </div>

        {/* The fan of showcase cards follows the mouse a little (mouse only; off for reduced motion). */}
        <div
          aria-hidden
          className="relative mx-auto mt-12 h-[calc(24rem*var(--k))] w-full max-w-4xl [--k:0.45] sm:[--k:0.75] lg:[--k:1]"
          style={{ ['--px' as string]: tilt.x, ['--py' as string]: tilt.y } as CSSProperties}
        >
          {FAN.map((c) => (
            <div
              key={c.id}
              className="fan-card"
              style={
                {
                  ['--w' as string]: 'calc(11.5rem * var(--k))',
                  ['--x' as string]: `calc(${c.x}rem * var(--k))`,
                  ['--y' as string]: `calc(${c.y}rem * var(--k))`,
                  ['--r' as string]: `${c.r}deg`,
                  ['--r0' as string]: `${c.r * 2}deg`,
                  ['--z' as string]: c.z,
                  ['--depth' as string]: c.depth,
                  ['--delay' as string]: `${c.delay}s`,
                  ['--c' as string]: rarityStyle(c.rarity).color,
                } as CSSProperties
              }
            >
              <div>
                <img src={`${IMG}/${c.id}/medium`} alt="" draggable={false} onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Numbers */}
      <section aria-label="The collection in numbers" className="grid gap-4 sm:grid-cols-3" data-reveal>
        <Stat id="sets" value={sets.length} label="booster sets" />
        <Stat id="cards" value={totalCards} label="cards to collect" />
        <Stat id="rarities" value={RARITY_ORDER.length} label="rarities, each with its own glow" />
      </section>

      {/* Set logos */}
      <section aria-label="Sets you can open" data-reveal>
        <h2 className="mb-6 text-center text-2xl font-bold sm:text-3xl">From Base Set to the newest packs</h2>
        <div className="marquee" aria-hidden>
          <div className="marquee-track">
            {[...logos, ...logos].map((s, i) => (
              <img key={`${s.id}-${i}`} src={s.logo} alt="" loading="lazy" className="h-20 w-40 shrink-0 object-contain" />
            ))}
          </div>
        </div>
        <p className="mt-4 text-center text-sm text-muted">Mega Evolution, Scarlet & Violet, Sword & Shield, Neo, E-Card and more.</p>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-title">
        <h2 id="how-title" className="mb-10 text-center text-2xl font-bold sm:text-3xl" data-reveal>How it works</h2>
        <ol className="grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="panel flex flex-col items-center gap-3 p-8 text-center" data-reveal style={{ ['--d' as string]: `${i * 0.15}s` } as CSSProperties}>
              <span className="step-icon grid size-16 place-items-center rounded-2xl bg-accent text-3xl text-accent-ink" style={{ ['--d' as string]: `${i * 0.4}s` } as CSSProperties} aria-hidden>
                <s.icon />
              </span>
              <h3 className="text-xl font-bold"><span className="text-muted">{i + 1}.</span> {s.title}</h3>
              <p className="text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Rarity showcase */}
      <section aria-labelledby="rarity-title" className="text-center">
        <h2 id="rarity-title" className="mb-3 text-2xl font-bold sm:text-3xl" data-reveal>The rarer the card, the bigger the show</h2>
        <p className="mx-auto mb-8 max-w-xl text-muted" data-reveal>Plain flips for commons, glows for holos, shimmer and bursts for the cards you dream about.</p>
        <ul className="flex flex-wrap justify-center gap-3" data-reveal>
          {SHOWCASE.map((r, i) => {
            const s = rarityStyle(r)
            return (
              <li key={r}>
                <span
                  className="rarity-chip inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-5 text-sm font-medium"
                  style={{ borderColor: s.color, color: s.color, ['--c' as string]: s.color, ['--d' as string]: `${i * 0.35}s` } as CSSProperties}
                >
                  <span className="size-2 rounded-full" style={{ background: s.color }} aria-hidden />
                  {s.label}
                </span>
              </li>
            )
          })}
        </ul>
      </section>

      {/* Final call to action */}
      <section aria-labelledby="cta-title" className="panel relative overflow-hidden px-6 py-16 text-center" data-reveal>
        <div aria-hidden className="orb -right-10 -top-10 size-64 bg-accent" style={{ opacity: 0.25 }} />
        <h2 id="cta-title" className="relative text-3xl font-bold sm:text-4xl">Ready to rip?</h2>
        <p className="relative mx-auto mt-3 max-w-md text-muted">Your first pack is one click away.</p>
        <Link to="/packs" className="btn-primary cta-glow relative mt-8 min-h-12 px-8 text-lg">Open a pack</Link>
      </section>
    </div>
  )
}
