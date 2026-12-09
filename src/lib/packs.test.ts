import { describe, expect, it } from 'vitest'
import me6 from '../../data/sets/me6.json'
import { createRng } from './rng'
import { generatePack, isHitSlot, PACK_SLOTS, slotsFor } from './packs'
import { loadSet } from './sets'
import base1 from '../../data/sets/base1.json'
import type { CardSet } from './sets'

const set = me6 as unknown as CardSet

describe('generatePack', () => {
  it('is deterministic for a given seed', () => {
    const a = generatePack(set, createRng(42)).map((c) => c.id)
    const b = generatePack(set, createRng(42)).map((c) => c.id)
    expect(a).toEqual(b)
  })

  it('fills every slot with no duplicate cards', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const pack = generatePack(set, createRng(seed))
      expect(pack).toHaveLength(PACK_SLOTS.length)
      expect(new Set(pack.map((c) => c.id)).size).toBe(pack.length)
    }
  })

  it('always opens with two commons but guarantees nothing after that', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const pack = generatePack(set, createRng(seed))
      expect(pack.slice(0, 2).every((c) => c.rarity === 'Common')).toBe(true)
    }
  })

  it('leaves roughly one pack in four without any rare or better', () => {
    const n = 4000
    let plain = 0
    for (let seed = 1; seed <= n; seed++) {
      const pack = generatePack(set, createRng(seed))
      if (pack.every((c) => c.rarity === 'Common' || c.rarity === 'Uncommon')) plain++
    }
    expect(plain / n).toBeGreaterThan(0.18)
    expect(plain / n).toBeLessThan(0.35)
  })

  it('falls back to other cards when a set lacks a slot rarity', () => {
    const tiny: Pick<CardSet, 'cards'> = { cards: set.cards.filter((c) => c.rarity === 'Common').slice(0, 12) }
    const pack = generatePack(tiny, createRng(3))
    expect(pack).toHaveLength(5)
    expect(new Set(pack.map((c) => c.id)).size).toBe(5)
  })
})

describe('vintage sets', () => {
  const base = base1 as unknown as CardSet

  it('can pull Rare Holo cards at roughly one pack in four, and often has no rare at all', () => {
    const n = 4000
    let holo = 0
    let noRare = 0
    for (let seed = 1; seed <= n; seed++) {
      const pack = generatePack(base, createRng(seed))
      if (pack.some((c) => c.rarity === 'Rare Holo')) holo++
      if (pack.every((c) => !['Rare', 'Rare Holo'].includes(c.rarity))) noRare++
    }
    expect(holo / n).toBeGreaterThan(0.2)
    expect(holo / n).toBeLessThan(0.4)
    expect(noRare / n).toBeGreaterThan(0.12)
    expect(noRare / n).toBeLessThan(0.3)
  })

  it('can include a basic Energy card', () => {
    const seen = new Set<string>()
    for (let seed = 1; seed <= 500; seed++) for (const c of generatePack(base, createRng(seed))) seen.add(c.rarity)
    expect(seen.has('Energy')).toBe(true)
  })
})

describe('modern pull rates (share of packs containing each rarity)', () => {
  const N = 20000

  async function rates(setId: string) {
    const set = await loadSet(setId)
    const counts = new Map<string, number>()
    for (let seed = 1; seed <= N; seed++) {
      for (const r of new Set(generatePack(set, createRng(seed)).map((c) => c.rarity))) counts.set(r, (counts.get(r) ?? 0) + 1)
    }
    return (r: string) => (counts.get(r) ?? 0) / N
  }

  it('match the published rates in a Mega Evolution set', async () => {
    const rate = await rates('me6')
    expect(rate('Double Rare')).toBeGreaterThan(0.18) // about 1 in 5
    expect(rate('Double Rare')).toBeLessThan(0.22)
    expect(rate('Illustration Rare')).toBeGreaterThan(0.095) // about 1 in 9 to 10
    expect(rate('Illustration Rare')).toBeLessThan(0.115)
    expect(rate('Ultra Rare')).toBeGreaterThan(0.075) // about 1 in 12
    expect(rate('Ultra Rare')).toBeLessThan(0.095)
    expect(rate('Special Illustration Rare')).toBeGreaterThan(0.009) // about 1 in 80
    expect(rate('Special Illustration Rare')).toBeLessThan(0.016)
    expect(rate('Mega Hyper Rare')).toBeGreaterThan(0.0015) // 1 in 130 to 1,000+
    expect(rate('Mega Hyper Rare')).toBeLessThan(0.008)
  })

  it('match them in a Scarlet & Violet set too (Hyper Rare instead of Mega Hyper Rare)', async () => {
    const rate = await rates('sv1')
    expect(rate('Double Rare')).toBeGreaterThan(0.18)
    expect(rate('Double Rare')).toBeLessThan(0.22)
    expect(rate('Illustration Rare')).toBeGreaterThan(0.095)
    expect(rate('Illustration Rare')).toBeLessThan(0.115)
    expect(rate('Special Illustration Rare')).toBeGreaterThan(0.009)
    expect(rate('Special Illustration Rare')).toBeLessThan(0.016)
    expect(rate('Hyper Rare')).toBeGreaterThan(0.0015)
    expect(rate('Hyper Rare')).toBeLessThan(0.008)
  })

  it('still leave about one pack in four without anything rare', async () => {
    const set = await loadSet('me6')
    let plain = 0
    for (let seed = 1; seed <= N; seed++) if (generatePack(set, createRng(seed)).every((c) => c.rarity === 'Common' || c.rarity === 'Uncommon')) plain++
    expect(plain / N).toBeGreaterThan(0.19)
    expect(plain / N).toBeLessThan(0.3)
  })

  it('never put two of the big hits in one pack by way of the hit slot and the slot before it', async () => {
    const set = await loadSet('me6')
    const big = new Set(['Double Rare', 'Illustration Rare', 'Ultra Rare', 'Special Illustration Rare', 'Mega Hyper Rare'])
    for (let seed = 1; seed <= 5000; seed++) {
      const pack = generatePack(set, createRng(seed))
      expect(pack.slice(0, 4).some((c) => big.has(c.rarity))).toBe(false) // only the fifth card can be a big hit
    }
  })

  it('leave sets from other eras exactly as they were', async () => {
    // Replacing the hit slot with its plain weights must give identical packs for a set that has none of the five rarities.
    const swsh = await loadSet('swsh7')
    const flat = slotsFor(swsh).map((slot) => (isHitSlot(slot) ? slot.base : slot))
    for (let seed = 1; seed <= 300; seed++) {
      expect(generatePack(swsh, createRng(seed)).map((c) => c.id)).toEqual(generatePack(swsh, createRng(seed), flat).map((c) => c.id))
    }
  })
})
