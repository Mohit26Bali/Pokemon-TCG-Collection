import { describe, expect, it, vi } from 'vitest'
import { allSets, familyOf, familyTotal, getChildren, loadPackPool, loadSet, sets } from './sets'
import { BONUS_RATE, generatePack } from './packs'
import { createRng } from './rng'
import { parseBackup } from '../db/backup'

// parseBackup reads the current settings as defaults; plain Node has no localStorage.
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined })

const PAIRS: [child: string, parent: string][] = [
  ['swsh9tg', 'swsh9'],
  ['swsh10tg', 'swsh10'],
  ['swsh11tg', 'swsh11'],
  ['swsh12tg', 'swsh12'],
  ['swsh12pt5gg', 'swsh12pt5'],
  ['swsh45sv', 'swsh45'],
  ['sma', 'sm115'],
]

describe('galleries and vaults', () => {
  it('each names the main set whose packs it comes out of', () => {
    for (const [child, parent] of PAIRS) {
      const c = allSets.find((s) => s.id === child)
      expect(c?.parent, child).toBe(parent)
      expect(c?.packable, child).toBe(false)
      expect(getChildren(parent).map((s) => s.id)).toContain(child)
    }
  })

  it('only ever point at a set you can open', () => {
    for (const s of allSets.filter((x) => x.parent)) expect(sets.some((p) => p.id === s.parent), s.id).toBe(true)
  })

  it('count towards the family total', () => {
    expect(familyTotal('swsh12')).toBe(215 + 30)
    expect(familyTotal('swsh12pt5')).toBe(160 + 70)
    expect(familyOf('swsh12').map((s) => s.id)).toEqual(['swsh12', 'swsh12tg'])
    expect(familyTotal('me6')).toBe(141)
    expect(familyOf('nope')).toEqual([])
  })

  it('load as a bonus pool beside the main cards', async () => {
    const pool = await loadPackPool('swsh12')
    expect(pool.cards).toHaveLength(215)
    expect(pool.bonus).toHaveLength(30)
    expect(pool.bonus.every((c) => c.id.startsWith('swsh12tg-'))).toBe(true)
    expect(pool.bonusSets.map((s) => s.id)).toEqual(['swsh12tg'])
    expect((await loadPackPool('me6')).bonus).toEqual([])
  })
})

describe('the bonus slot', () => {
  it('gives a gallery card in about a quarter of packs, always in the fourth slot', async () => {
    const pool = await loadPackPool('swsh12')
    const n = 4000
    let withBonus = 0
    for (let seed = 1; seed <= n; seed++) {
      const pack = generatePack(pool, createRng(seed))
      const at = pack.map((c, i) => (c.id.startsWith('swsh12tg-') ? i : -1)).filter((i) => i >= 0)
      if (at.length) {
        withBonus++
        expect(at).toEqual([3])
      }
      expect(new Set(pack.map((c) => c.id)).size).toBe(5)
    }
    expect(withBonus / n).toBeGreaterThan(BONUS_RATE - 0.04)
    expect(withBonus / n).toBeLessThan(BONUS_RATE + 0.04)
  })

  it('reaches every gallery card, including the rare ones', async () => {
    const pool = await loadPackPool('swsh12')
    const seen = new Set<string>()
    for (let seed = 1; seed <= 6000; seed++) for (const c of generatePack(pool, createRng(seed))) if (c.id.startsWith('swsh12tg-')) seen.add(c.id)
    expect(seen.size).toBe(30)
  })

  it('does not change the odds of sets without a gallery or vault', async () => {
    const plain = await loadSet('me6')
    const a = generatePack(plain, createRng(42)).map((c) => c.id)
    const b = generatePack({ ...(await loadPackPool('me6')) }, createRng(42)).map((c) => c.id)
    expect(b).toEqual(a)
  })

  it('keeps gallery cards out of the normal rarity slots', async () => {
    const pool = await loadPackPool('sm115') // Hidden Fates + its Shiny Vault
    for (let seed = 1; seed <= 1500; seed++) {
      const pack = generatePack(pool, createRng(seed))
      pack.forEach((c, i) => {
        if (c.id.startsWith('sma-')) expect(i).toBe(3)
      })
    }
  })

  it('still fills the pack if the bonus pool is exhausted', () => {
    const cards = Array.from({ length: 12 }, (_, i) => ({ id: `x-${i}`, number: String(i), name: 'c', rarity: 'Common', variant: 'normal', images: { small: '', medium: '', large: '' } }))
    const pack = generatePack({ cards, bonus: [] }, createRng(1))
    expect(pack).toHaveLength(5)
  })
})

describe('backups with gallery cards', () => {
  it('accept a gallery card, because its set is its own', () => {
    const r = parseBackup(
      JSON.stringify({
        app: 'pack-vault',
        version: 1,
        collection: [{ cardId: 'swsh12tg-TG01', setId: 'swsh12tg', count: 1, firstPulledAt: '2026-12-09T00:00:00Z' }],
        packs: [],
        binders: [],
      }),
    )
    expect(r.ok && r.summary.uniqueCards).toBe(1)
  })
})
