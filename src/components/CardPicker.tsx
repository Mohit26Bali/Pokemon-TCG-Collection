import { useMemo, useState } from 'react'
import { Dialog } from './Dialog'
import { CardTile } from './CardTile'
import { RarityBadge } from './RarityBadge'
import { useCards } from '../lib/sets'
import { rarityStyle } from '../lib/rarity'
import { useOwned } from '../hooks/useOwned'

interface Props {
  open: boolean
  placed: Set<string>
  onPick: (cardId: string) => void
  onClose: () => void
}

export function CardPicker({ open, placed, onPick, onClose }: Props) {
  const owned = useOwned()
  const { data: ownedCards, loading } = useCards(open && owned ? [...owned.keys()] : [])
  const [query, setQuery] = useState('')

  const cards = useMemo(
    () =>
      [...(ownedCards?.values() ?? [])].filter((c) => !placed.has(c.id) && c.name.toLowerCase().includes(query.trim().toLowerCase())).sort(
        (a, b) => rarityStyle(b.rarity).tier - rarityStyle(a.rarity).tier,
      ),
    [ownedCards, placed, query],
  )

  return (
    <Dialog open={open} title="Choose a card" onClose={onClose} wide>
      <label className="mb-4 flex flex-col gap-1 text-sm">
        Search your cards
        <input className="field" type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
      </label>
      {loading && owned?.size ? (
        <p className="py-8 text-center text-sm text-muted">Loading your cards…</p>
      ) : cards.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">
          {owned?.size ? 'No matching cards left to add.' : 'You have no cards yet. Open a pack first.'}
        </p>
      ) : (
        <ul className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3 md:grid-cols-4">
          {cards.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => onPick(c.id)} aria-label={`Add ${c.name}, ${c.rarity}`} className="flex w-full flex-col gap-1.5 rounded-xl text-left">
                <CardTile card={c} />
                <span className="truncate text-xs">{c.name}</span>
                <RarityBadge rarity={c.rarity} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  )
}
