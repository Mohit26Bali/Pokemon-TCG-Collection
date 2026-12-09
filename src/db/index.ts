import Dexie, { type EntityTable } from 'dexie'

export interface OwnedCard {
  cardId: string
  setId: string
  count: number
  firstPulledAt: string
}

export interface OpenedPack {
  id?: number
  setId: string
  openedAt: string
  cardIds: string[]
}

export const SLOTS_PER_PAGE = 9

export interface Binder {
  id?: number
  name: string
  pages: number
  /** One entry per slot (pages × 9); a card id or null for an empty slot. */
  slots: (string | null)[]
  createdAt: string
}

export const db = new Dexie('pack-vault') as Dexie & {
  collection: EntityTable<OwnedCard, 'cardId'>
  packs: EntityTable<OpenedPack, 'id'>
  binders: EntityTable<Binder, 'id'>
}

db.version(1).stores({
  collection: 'cardId, setId',
  packs: '++id, setId, openedAt',
})
db.version(2).stores({
  collection: 'cardId, setId',
  packs: '++id, setId, openedAt',
  binders: '++id, createdAt',
})

/** Saves an opened pack and returns which of its cards were new to the collection. */
export async function savePack(setId: string, cardIds: string[]): Promise<Set<string>> {
  const now = new Date().toISOString()
  const fresh = new Set<string>()
  await db.transaction('rw', db.collection, db.packs, async () => {
    await db.packs.add({ setId, openedAt: now, cardIds })
    for (const cardId of cardIds) {
      const existing = await db.collection.get(cardId)
      if (existing) await db.collection.update(cardId, { count: existing.count + 1 })
      else {
        fresh.add(cardId)
        // A card belongs to the set in its own id (a Trainer Gallery card is not in the set whose pack it came from).
        await db.collection.add({ cardId, setId: cardId.split('-')[0], count: 1, firstPulledAt: now })
      }
    }
  })
  return fresh
}

export async function createBinder(name: string, pages: number): Promise<number> {
  const clean = name.trim()
  if (!clean) throw new Error('A binder needs a name')
  if (!Number.isInteger(pages) || pages < 1 || pages > 30) throw new Error('Pages must be between 1 and 30')
  return (await db.binders.add({ name: clean, pages, slots: Array(pages * SLOTS_PER_PAGE).fill(null), createdAt: new Date().toISOString() })) as number
}

/** Puts a card in a slot. The card must be owned, and can only appear once per binder. */
export async function placeCard(binderId: number, slot: number, cardId: string): Promise<void> {
  await db.transaction('rw', db.binders, db.collection, async () => {
    const binder = await db.binders.get(binderId)
    if (!binder) throw new Error('Binder not found')
    if (slot < 0 || slot >= binder.slots.length) throw new Error('No such slot')
    if (!(await db.collection.get(cardId))) throw new Error('You do not own that card')
    if (binder.slots.includes(cardId)) throw new Error('That card is already in this binder')
    const slots = [...binder.slots]
    slots[slot] = cardId
    await db.binders.update(binderId, { slots })
  })
}

export async function clearSlot(binderId: number, slot: number): Promise<void> {
  const binder = await db.binders.get(binderId)
  if (!binder) return
  const slots = [...binder.slots]
  slots[slot] = null
  await db.binders.update(binderId, { slots })
}

export async function renameBinder(binderId: number, name: string): Promise<void> {
  const clean = name.trim()
  if (!clean) throw new Error('A binder needs a name')
  await db.binders.update(binderId, { name: clean })
}

export async function deleteBinder(binderId: number): Promise<void> {
  await db.binders.delete(binderId)
}

export async function resetCollection(): Promise<void> {
  await db.transaction('rw', db.collection, db.packs, db.binders, async () => {
    await db.collection.clear()
    await db.packs.clear()
    await db.binders.clear()
  })
}
