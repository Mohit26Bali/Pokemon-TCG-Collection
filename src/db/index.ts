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

export const db = new Dexie('pack-vault') as Dexie & {
  collection: EntityTable<OwnedCard, 'cardId'>
  packs: EntityTable<OpenedPack, 'id'>
}

db.version(1).stores({
  collection: 'cardId, setId',
  packs: '++id, setId, openedAt',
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
        await db.collection.add({ cardId, setId, count: 1, firstPulledAt: now })
      }
    }
  })
  return fresh
}

export async function resetCollection(): Promise<void> {
  await db.transaction('rw', db.collection, db.packs, async () => {
    await db.collection.clear()
    await db.packs.clear()
  })
}
