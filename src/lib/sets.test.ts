import { describe, expect, it } from 'vitest'
import { sets } from './sets'
import { isKnownRarity } from './rarity'
import { createRng } from './rng'
import { generatePack, PACK_SLOTS } from './packs'

describe.each(sets.map((s) => [s.id, s] as const))('set %s', (_id, set) => {
  it('has as many unique cards as its stated total', () => {
    expect(set.cards).toHaveLength(set.total)
    expect(new Set(set.cards.map((c) => c.id)).size).toBe(set.total)
  })

  it('uses only rarities the app has a style for', () => {
    const unknown = [...new Set(set.cards.map((c) => c.rarity))].filter((r) => !isKnownRarity(r))
    expect(unknown).toEqual([])
  })

  it('points every card at images under its own id', () => {
    for (const c of set.cards) expect(c.images.small).toBe(`https://images.scrydex.com/pokemon/${c.id}/small`)
  })

  it('always generates a full, duplicate-free pack', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const pack = generatePack(set, createRng(seed))
      expect(pack).toHaveLength(PACK_SLOTS.length)
      expect(new Set(pack.map((c) => c.id)).size).toBe(pack.length)
    }
  })
})
