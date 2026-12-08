import { useState } from 'react'
import type { Card } from '../lib/sets'
import { rarityStyle } from '../lib/rarity'
import { Tilt } from './Tilt'

interface Props {
  card: Card
  revealed: boolean
  effects: boolean
  onTap: () => void
}

const PARTICLES = (n: number) => Array.from({ length: n }, (_, i) => ({ a: (360 / n) * i, d: 110 + (i % 3) * 40 }))

export function RevealCard({ card, revealed, effects, onTap }: Props) {
  const style = rarityStyle(card.rarity)
  const [nonce, setNonce] = useState(0)
  const [failed, setFailed] = useState(false)
  const particles = style.tier >= 6 ? PARTICLES(28) : style.tier >= 5 ? PARTICLES(16) : []

  return (
    <div
      className="fx relative"
      data-tier={style.tier}
      data-on={effects}
      data-revealed={revealed}
      style={{ ['--c' as string]: style.color }}
    >
      <Tilt className="rounded-2xl" max={9}>
      <button
        type="button"
        onClick={onTap}
        className="flip block aspect-[63/88] w-[min(72vw,17rem)] cursor-pointer rounded-2xl"
        data-revealed={revealed}
        aria-label={revealed ? `${card.name}, ${style.label}. Tap for next` : 'Reveal card'}
      >
        <span className="flip-inner block">
          <span className="flip-face flip-back grid place-items-center border border-line bg-gradient-to-br from-raised to-surface">
            <span className="grid size-20 place-items-center rounded-full border-2 border-accent/60 text-accent" aria-hidden>
              <span className="size-8 rounded-full border-2 border-accent/60" />
            </span>
            <span className="absolute bottom-5 text-sm font-medium text-muted">Tap to reveal</span>
          </span>
          <span className="flip-face flip-front flip-frame bg-raised">
            {failed ? (
              <span className="grid h-full place-items-center p-4 text-center text-sm text-muted">
                <span>
                  {card.name}
                  <br />
                  <span className="text-xs">Image couldn’t load</span>
                </span>
              </span>
            ) : (
              <img
                key={nonce}
                src={`${card.images.medium}${nonce ? `?r=${nonce}` : ''}`}
                alt=""
                className="h-full w-full object-cover"
                draggable={false}
                onError={() => setFailed(true)}
              />
            )}
          </span>
        </span>
      </button>
      </Tilt>

      {failed && revealed && (
        <button
          type="button"
          className="btn-quiet mt-3 w-full"
          onClick={() => {
            setFailed(false)
            setNonce((n) => n + 1)
          }}
        >
          Retry image
        </button>
      )}

      {particles.map((p, i) => (
        <span key={i} className="fx-particle" aria-hidden style={{ ['--a' as string]: `${p.a}deg`, ['--d' as string]: `${p.d}px` }} />
      ))}
      {style.tier >= 6 && <span className="fx-flash" aria-hidden />}
    </div>
  )
}
