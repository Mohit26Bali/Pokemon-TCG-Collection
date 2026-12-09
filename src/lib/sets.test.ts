import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { allSets, getSetInfo, loadCards, loadPackPool, loadSet, sets, setIdOf } from './sets'
import { isKnownRarity } from './rarity'
import { createRng } from './rng'
import { generatePack, slotsFor } from './packs'

describe('set index', () => {
  const files = readdirSync('data/sets').filter((f) => f.endsWith('.json'))

  it('has exactly one entry per set file, and none are stale', () => {
    expect(allSets.map((s) => s.id).sort()).toEqual(files.map((f) => f.replace('.json', '')).sort())
    for (const f of files) {
      const full = JSON.parse(readFileSync(`data/sets/${f}`, 'utf8'))
      const entry = allSets.find((s) => s.id === full.id)
      expect(entry, full.id).toMatchObject({ name: full.name, series: full.series, total: full.total, release_date: full.release_date })
      expect(entry?.packable !== false, full.id).toBe(full.packable !== false)
    }
  })

  it('is sorted newest first and contains no cards', () => {
    const dates = allSets.map((s) => s.release_date)
    expect([...dates].sort().reverse()).toEqual(dates)
    expect(allSets.every((s) => !('cards' in s))).toBe(true)
  })
})

describe.each(allSets.map((s) => [s.id] as const))('set data %s', (id) => {
  it('has as many unique cards as its stated total', async () => {
    const set = await loadSet(id)
    expect(set.cards).toHaveLength(set.total)
    expect(new Set(set.cards.map((c) => c.id)).size).toBe(set.total)
  })

  it('uses only rarities the app has a style for', async () => {
    const set = await loadSet(id)
    const unknown = [...new Set(set.cards.map((c) => c.rarity))].filter((r) => !isKnownRarity(r))
    expect(unknown).toEqual([])
  })

  it('points every card at images under its own id', async () => {
    const set = await loadSet(id)
    for (const c of set.cards) expect(c.images.small).toBe(`https://images.scrydex.com/pokemon/${encodeURIComponent(c.id)}/small`)
  })
})

describe.each(sets.map((s) => [s.id] as const))('packs from %s', (id) => {
  it('can pull every rarity the set contains', async () => {
    const pool = await loadPackPool(id)
    const pullable = new Set(slotsFor(pool).flatMap((slot) => Object.keys(slot)))
    // Gallery and vault cards come through the bonus slot, whatever their rarity.
    const own = [...new Set(pool.cards.map((c) => c.rarity))].filter((r) => !pullable.has(r))
    expect(own).toEqual([])
  })

  it('always generates a full, duplicate-free pack', async () => {
    const pool = await loadPackPool(id)
    for (let seed = 1; seed <= 200; seed++) {
      const pack = generatePack(pool, createRng(seed))
      expect(pack).toHaveLength(slotsFor(pool).length)
      expect(new Set(pack.map((c) => c.id)).size).toBe(pack.length)
    }
  })
})

describe('loading', () => {
  it('finds the set a card id belongs to', () => {
    expect(setIdOf('me6-1')).toBe('me6')
    expect(setIdOf('sv3pt5-12')).toBe('sv3pt5')
    expect(setIdOf('ex10-?')).toBe('ex10')
    expect(setIdOf('me55-R')).toBe('me55')
  })

  it('loads only the sets a list of cards needs', async () => {
    const found = await loadCards(['me6-1', 'base1-4', 'ex10-?', 'nope-1'])
    expect(found.get('me6-1')?.name).toBe('Heracross')
    expect(found.get('base1-4')?.name).toBe('Charizard')
    expect(found.get('ex10-?')?.name).toBe('Unown')
    expect(found.has('nope-1')).toBe(false)
  })

  it('rejects an unknown set and does not cache the failure', async () => {
    await expect(loadSet('nope')).rejects.toThrow('Unknown set')
    await expect(loadSet('nope')).rejects.toThrow('Unknown set')
  })

  it('keeps promo and starter-deck sets out of the pack list', () => {
    expect(getSetInfo('mep')).toBeUndefined()
    expect(getSetInfo('tk1a')).toBeUndefined()
    expect(getSetInfo('svp')).toBeUndefined()
    expect(getSetInfo('me6')?.name).toBe('Delta Reign')
    expect(allSets.some((s) => s.id === 'mep')).toBe(true)
  })
})
