import { useEffect, useState } from 'react'
import setIndex from '../../data/set-index.json'

export interface Card {
  id: string
  number: string
  name: string
  rarity: string
  variant: string
  images: { small: string; medium: string; large: string }
}

/** What the app knows about a set at startup: no cards, so the list stays small as sets are added. */
export interface SetInfo {
  id: string
  name: string
  series: string
  total: number
  release_date: string
  logo: string
  symbol: string
  /** False for promo sets and starter decks: their cards exist in the data but cannot be opened as a booster. */
  packable?: boolean
  /** For a gallery or vault: the main set whose packs these cards come out of. */
  parent?: string
}

export interface CardSet extends SetInfo {
  cards: Card[]
}

/** Every set in the data, newest first, including promo sets that are not sold as boosters. */
export const allSets: SetInfo[] = setIndex as SetInfo[]

/** Sets that can be opened as packs. This is what the pack list, collection and stats use. */
export const sets: SetInfo[] = allSets.filter((s) => s.packable !== false)

/** The galleries and vaults that come out of a main set's packs (empty for most sets). */
export function getChildren(id: string): SetInfo[] {
  return allSets.filter((s) => s.parent === id)
}

/** A main set together with its galleries and vaults: the cards you can collect from its packs. */
export function familyOf(id: string): SetInfo[] {
  const main = allSets.find((s) => s.id === id)
  return main ? [main, ...getChildren(id)] : []
}

/** How many cards a set's packs can give: its own plus its galleries and vaults. */
export function familyTotal(id: string): number {
  return familyOf(id).reduce((n, s) => n + s.total, 0)
}

export function getSetInfo(id: string | undefined): SetInfo | undefined {
  return sets.find((s) => s.id === id)
}

// Each set's cards are their own file, fetched the first time that set is needed.
const loaders = import.meta.glob<CardSet>('../../data/sets/*.json', { import: 'default' })
const cache = new Map<string, Promise<CardSet>>()

/** What a pack draws from: the set's own cards, plus the cards of its galleries and vaults as a bonus pool. */
export interface PackPool extends CardSet {
  bonus: Card[]
  /** The bonus sets, for labelling. */
  bonusSets: SetInfo[]
}

export async function loadPackPool(id: string): Promise<PackPool> {
  const [main, ...rest] = await Promise.all([loadSet(id), ...getChildren(id).map((c) => loadSet(c.id))])
  return { ...main, bonus: rest.flatMap((c) => c.cards), bonusSets: getChildren(id) }
}

export function loadSet(id: string): Promise<CardSet> {
  let p = cache.get(id)
  if (!p) {
    const load = loaders[`../../data/sets/${id}.json`]
    p = load ? load() : Promise.reject(new Error(`Unknown set "${id}"`))
    // A failed load (for example a dropped connection) must be retried next time, not cached.
    p.catch(() => cache.delete(id))
    cache.set(id, p)
  }
  return p
}

/** A card id is "<setId>-<number>", and set ids never contain a hyphen. */
export function setIdOf(cardId: string): string {
  return cardId.split('-')[0]
}

/** Looks up cards by id, loading only the sets those cards belong to. */
export async function loadCards(ids: Iterable<string>): Promise<Map<string, Card>> {
  const wanted = new Set(ids)
  const setIds = [...new Set([...wanted].map(setIdOf))]
  const loaded = await Promise.all(setIds.map((id) => loadSet(id).catch(() => undefined)))
  const found = new Map<string, Card>()
  for (const set of loaded) for (const c of set?.cards ?? []) if (wanted.has(c.id)) found.set(c.id, c)
  return found
}

export interface Loaded<T> {
  data: T | undefined
  loading: boolean
  error: boolean
}

/** Loads one set's cards; `data` is undefined while loading or if the set doesn't exist. */
export function useSet(id: string | undefined): Loaded<CardSet> {
  const [state, setState] = useState<{ id?: string; data?: CardSet; error: boolean }>({ error: false })
  useEffect(() => {
    if (!id) return
    let cancelled = false
    loadSet(id).then(
      (data) => !cancelled && setState({ id, data, error: false }),
      () => !cancelled && setState({ id, error: true }),
    )
    return () => {
      cancelled = true
    }
  }, [id])
  const current = state.id === id
  return { data: current ? state.data : undefined, loading: !!id && !current, error: current && state.error }
}

/** Like useSet, but with the set's galleries and vaults attached as the bonus pool. */
export function usePackPool(id: string | undefined): Loaded<PackPool> {
  const [state, setState] = useState<{ id?: string; data?: PackPool; error: boolean }>({ error: false })
  useEffect(() => {
    if (!id) return
    let cancelled = false
    loadPackPool(id).then(
      (data) => !cancelled && setState({ id, data, error: false }),
      () => !cancelled && setState({ id, error: true }),
    )
    return () => {
      cancelled = true
    }
  }, [id])
  const current = state.id === id
  return { data: current ? state.data : undefined, loading: !!id && !current, error: current && state.error }
}

/** Loads the given cards by id (from whichever sets they belong to). */
export function useCards(ids: string[]): Loaded<Map<string, Card>> {
  const key = [...ids].sort().join(',')
  const [state, setState] = useState<{ key?: string; data?: Map<string, Card> }>({})
  useEffect(() => {
    let cancelled = false
    loadCards(key ? key.split(',') : []).then((data) => !cancelled && setState({ key, data }))
    return () => {
      cancelled = true
    }
  }, [key])
  const current = state.key === key
  return { data: current ? state.data : undefined, loading: !current, error: false }
}
