import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { clearSlot, createBinder, db, deleteBinder, placeCard, resetCollection, savePack } from './index'

beforeEach(async () => {
  await resetCollection()
})

describe('savePack', () => {
  it('marks first-time cards as new and counts duplicates', async () => {
    const first = await savePack('me6', ['me6-1', 'me6-2', 'me6-1'])
    expect([...first].sort()).toEqual(['me6-1', 'me6-2'])
    expect((await db.collection.get('me6-1'))?.count).toBe(2)

    const second = await savePack('me6', ['me6-1', 'me6-3'])
    expect([...second]).toEqual(['me6-3'])
    expect((await db.collection.get('me6-1'))?.count).toBe(3)
    expect(await db.packs.count()).toBe(2)
  })

  it('resetCollection clears everything', async () => {
    await savePack('me6', ['me6-1'])
    await resetCollection()
    expect(await db.collection.count()).toBe(0)
    expect(await db.packs.count()).toBe(0)
  })
})

describe('gallery and vault cards', () => {
  it('belong to the set in their own id, not the set whose pack they came from', async () => {
    await savePack('swsh12', ['swsh12-1', 'swsh12tg-TG01'])
    expect((await db.collection.get('swsh12-1'))?.setId).toBe('swsh12')
    expect((await db.collection.get('swsh12tg-TG01'))?.setId).toBe('swsh12tg')
    expect((await db.packs.toArray())[0].setId).toBe('swsh12')
  })
})

describe('binders', () => {
  it('creates a binder with empty slots and validates input', async () => {
    const id = await createBinder('  Favourites ', 2)
    const b = await db.binders.get(id)
    expect(b?.name).toBe('Favourites')
    expect(b?.slots).toHaveLength(18)
    await expect(createBinder('   ', 1)).rejects.toThrow()
    await expect(createBinder('x', 0)).rejects.toThrow()
    await expect(createBinder('x', 31)).rejects.toThrow()
  })

  it('only places owned cards, once per binder, and can clear a slot', async () => {
    const id = await createBinder('Test', 1)
    await expect(placeCard(id, 0, 'me6-1')).rejects.toThrow('own')
    await savePack('me6', ['me6-1', 'me6-2'])
    await placeCard(id, 0, 'me6-1')
    await expect(placeCard(id, 1, 'me6-1')).rejects.toThrow('already')
    await expect(placeCard(id, 99, 'me6-2')).rejects.toThrow('slot')
    await placeCard(id, 4, 'me6-2')
    expect((await db.binders.get(id))?.slots.filter(Boolean)).toEqual(['me6-1', 'me6-2'])
    await clearSlot(id, 0)
    expect((await db.binders.get(id))?.slots[0]).toBeNull()
  })

  it('deletes a binder, and reset removes binders too', async () => {
    const a = await createBinder('A', 1)
    await createBinder('B', 1)
    await deleteBinder(a)
    expect(await db.binders.count()).toBe(1)
    await resetCollection()
    expect(await db.binders.count()).toBe(0)
  })
})
