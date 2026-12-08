import { useState } from 'react'
import type { Card } from '../lib/sets'
import { Tilt } from './Tilt'

interface Props {
  card: Card
  size?: 'small' | 'medium'
  owned?: boolean
}

/** Placeholder-safe card image: a fixed 63:88 box (a real card is 63 × 88 mm) so the grid never jumps while images load. */
export function CardTile({ card, size = 'small', owned = true }: Props) {
  const [failed, setFailed] = useState(false)
  return (
    <Tilt className="aspect-[63/88] overflow-hidden rounded-xl border border-line bg-raised shadow-card">
      {failed ? (
        <div className="grid h-full place-items-center p-2 text-center text-xs text-muted">{card.name}</div>
      ) : (
        <img
          src={card.images[size]}
          alt={card.name}
          loading="lazy"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover transition ${owned ? '' : 'opacity-35 grayscale'}`}
        />
      )}
    </Tilt>
  )
}
