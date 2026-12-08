import { describe, expect, it } from 'vitest'
import me6 from '../../data/sets/me6.json'
import { createRng } from './rng'
import { generatePack, PACK_SLOTS } from './packs'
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

  it('keeps big hits rare', () => {
    const n = 6000
    let special = 0
    let mega = 0
    for (let seed = 1; seed <= n; seed++) {
      const pack = generatePack(set, createRng(seed))
      if (pack.some((c) => c.rarity === 'Special Illustration Rare')) special++
      if (pack.some((c) => c.rarity === 'Mega Hyper Rare')) mega++
    }
    expect(special / n).toBeGreaterThan(0.02)
    expect(special / n).toBeLessThan(0.055)
    expect(mega / n).toBeLessThan(0.015)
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
