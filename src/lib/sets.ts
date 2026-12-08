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
  cards: Card[]
}

// Every generated set file under data/sets is picked up automatically.
const files = import.meta.glob<CardSet>('../../data/sets/*.json', { eager: true, import: 'default' })

export const sets: CardSet[] = Object.values(files).sort((a, b) => b.release_date.localeCompare(a.release_date))

export function getSet(id: string | undefined): CardSet | undefined {
  return sets.find((s) => s.id === id)
}
