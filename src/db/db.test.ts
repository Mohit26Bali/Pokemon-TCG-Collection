import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db, resetCollection, savePack } from './index'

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
