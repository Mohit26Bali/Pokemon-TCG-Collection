export interface Card {
  id: string
  number: string
  name: string
  rarity: string
  variant: string
  images: { small: string; medium: string; large: string }
}

export interface CardSet {
  id: string
  name: string
  series: string
  code: string
  total: number
  printed_total: number
  release_date: string
  logo: string
  symbol: string
  /** False for promo sets: their cards exist in the data but cannot be opened from a booster. */
  packable?: boolean
  cards: Card[]
}

// Every generated set file under data/sets is picked up automatically.
const files = import.meta.glob<CardSet>('../../data/sets/*.json', { eager: true, import: 'default' })

/** Every set in the data, including promo sets that are not sold as boosters. */
export const allSets: CardSet[] = Object.values(files).sort((a, b) => b.release_date.localeCompare(a.release_date))

/** Sets that can be opened as packs. This is what the pack list, collection and stats use. */
export const sets: CardSet[] = allSets.filter((s) => s.packable !== false)

export function getSet(id: string | undefined): CardSet | undefined {
  return sets.find((s) => s.id === id)
}
