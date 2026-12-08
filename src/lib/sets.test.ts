import { describe, expect, it } from 'vitest'
import { allSets, sets } from './sets'
import { isKnownRarity } from './rarity'
import { createRng } from './rng'
import { generatePack, slotsFor } from './packs'

describe.each(allSets.map((s) => [s.id, s] as const))('set data %s', (_id, set) => {
  it('has as many unique cards as its stated total', () => {
    expect(set.cards).toHaveLength(set.total)
    expect(new Set(set.cards.map((c) => c.id)).size).toBe(set.total)
  })

  it('uses only rarities the app has a style for', () => {
    const unknown = [...new Set(set.cards.map((c) => c.rarity))].filter((r) => !isKnownRarity(r))
    expect(unknown).toEqual([])
  })

  it('points every card at images under its own id', () => {
    for (const c of set.cards) expect(c.images.small).toBe(`https://images.scrydex.com/pokemon/${encodeURIComponent(c.id)}/small`)
  })

})

describe.each(sets.map((s) => [s.id, s] as const))('packs from %s', (_id, set) => {
  it('always generates a full, duplicate-free pack', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const pack = generatePack(set, createRng(seed))
      expect(pack).toHaveLength(slotsFor(set).length)
      expect(new Set(pack.map((c) => c.id)).size).toBe(pack.length)
    }
  })
})

describe('promo sets', () => {
  it('are kept out of the pack list', () => {
    expect(sets.some((s) => s.id === 'mep')).toBe(false)
    expect(allSets.some((s) => s.id === 'mep')).toBe(true)
  })
})
