import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { backupFileName, exportBackup, importBackup, MAX_BACKUP_BYTES, parseBackup, summarize, type Backup } from './backup'
import { createBinder, db, placeCard, resetCollection, savePack } from './index'

// The settings live in localStorage and on <html>; the tests run in plain Node, so give them a tiny stand-in.
const store = new Map<string, string>()
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) })
vi.stubGlobal('document', { documentElement: { dataset: {} as Record<string, string> } })

beforeEach(async () => {
  store.clear()
  await resetCollection()
})

async function sample(): Promise<Backup> {
  await savePack('me6', ['me6-1', 'me6-2', 'me6-136'])
  await savePack('base1', ['base1-4', 'me6-1'])
  const id = await createBinder('Best', 2)
  await placeCard(id, 0, 'me6-136')
  await placeCard(id, 5, 'base1-4')
  store.set('pack-vault:theme', 'blue')
  store.set('pack-vault:effects', 'off')
  return exportBackup()
}

describe('export and import', () => {
  it('round-trips everything, including settings', async () => {
    const backup = await sample()
    const text = JSON.stringify(backup)
    await resetCollection()
    store.clear()

    const parsed = parseBackup(text)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    await importBackup(parsed.backup)

    expect(await db.collection.toArray()).toEqual(backup.collection)
    expect((await db.packs.toArray()).map((p) => ({ setId: p.setId, cardIds: p.cardIds }))).toEqual(backup.packs.map((p) => ({ setId: p.setId, cardIds: p.cardIds })))
    expect(await db.binders.toArray()).toEqual(backup.binders)
    expect(store.get('pack-vault:theme')).toBe('blue')
    expect(store.get('pack-vault:effects')).toBe('off')
  })

  it('replaces what is already there instead of merging', async () => {
    const backup = await sample()
    await savePack('me6', ['me6-50'])
    await createBinder('Extra', 1)
    await importBackup(backup)
    expect(await db.collection.get('me6-50')).toBeUndefined()
    expect(await db.binders.count()).toBe(1)
    expect(await db.collection.count()).toBe(backup.collection.length)
  })

  it('summarises totals', async () => {
    const backup = await sample()
    expect(summarize(backup)).toEqual({ cards: 5, uniqueCards: 4, packs: 2, binders: 1 })
  })

  it('names the file by date', () => {
    expect(backupFileName(new Date('2026-12-09T10:00:00Z'))).toBe('pack-vault-backup-2026-12-09.json')
  })
})

describe('parseBackup rejects bad files without touching anything', () => {
  const base = (over: Record<string, unknown> = {}) =>
    JSON.stringify({ app: 'pack-vault', version: 1, exportedAt: '2026-12-09T00:00:00Z', collection: [], packs: [], binders: [], settings: {}, ...over })
  const card = (over: Record<string, unknown> = {}) => ({ cardId: 'me6-1', setId: 'me6', count: 1, firstPulledAt: '2026-12-09T00:00:00Z', ...over })
  const binder = (over: Record<string, unknown> = {}) => ({ name: 'B', pages: 1, slots: Array(9).fill(null), createdAt: '2026-12-09T00:00:00Z', ...over })

  const bad: [string, string, RegExp][] = [
    ['not JSON', '{nope', /not valid JSON/],
    ['an array', '[]', /not a Pack Vault backup/],
    ['another app', JSON.stringify({ app: 'other', version: 1 }), /not a Pack Vault backup/],
    ['a newer version', base({ version: 2 }), /version 2/],
    ['missing lists', JSON.stringify({ app: 'pack-vault', version: 1 }), /missing/],
    ['a bad card id', base({ collection: [card({ cardId: 'nonsense' })] }), /invalid card id/],
    ['a zero count', base({ collection: [card({ count: 0 })] }), /invalid count/],
    ['a fractional count', base({ collection: [card({ count: 1.5 })] }), /invalid count/],
    ['an absurd count', base({ collection: [card({ count: 99999 })] }), /invalid count/],
    ['a bad date', base({ collection: [card({ firstPulledAt: 'yesterday-ish' })] }), /invalid date/],
    ['the wrong set', base({ collection: [card({ setId: 'sv1' })] }), /wrong set/],
    ['a duplicate card', base({ collection: [card(), card()] }), /more than once/],
    ['a bad pack', base({ packs: [{ setId: 'me6', openedAt: 'x', cardIds: [] }] }), /history is invalid/],
    ['an oversized pack', base({ packs: [{ setId: 'me6', openedAt: '2026-12-09T00:00:00Z', cardIds: Array(21).fill('me6-1') }] }), /invalid cards/],
    ['an unnamed binder', base({ binders: [binder({ name: '  ' })] }), /invalid name/],
    ['too many pages', base({ binders: [binder({ pages: 31, slots: Array(279).fill(null) })] }), /pages/],
    ['wrong slot count', base({ binders: [binder({ slots: [null] })] }), /wrong number of slots/],
    ['a bad slot value', base({ binders: [binder({ slots: [5, ...Array(8).fill(null)] })] }), /invalid slot/],
  ]
  it.each(bad)('rejects %s', (_label, text, error) => {
    const r = parseBackup(text)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toMatch(error)
  })

  it('rejects an oversized file', () => {
    expect(parseBackup(' '.repeat(MAX_BACKUP_BYTES + 1)).ok).toBe(false)
  })

  it('leaves out cards from unknown sets and empties binder slots that point at missing cards', () => {
    const r = parseBackup(
      base({
        collection: [card(), card({ cardId: 'zzz9-1', setId: 'zzz9' })],
        binders: [binder({ slots: ['me6-1', 'me6-2', 'me6-1', ...Array(6).fill(null)] })],
      }),
    )
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.backup.collection.map((c) => c.cardId)).toEqual(['me6-1'])
    expect(r.backup.binders[0].slots.filter(Boolean)).toEqual(['me6-1'])
    expect(r.notes.join(' ')).toMatch(/1 card/)
    expect(r.notes.join(' ')).toMatch(/2 binder slots/)
  })

  it('falls back to current settings when the backup has none or bad ones', () => {
    const r = parseBackup(base({ settings: { theme: 'neon', effects: 'yes' } }))
    expect(r.ok && r.backup.settings).toEqual({ theme: 'yellow', effects: true })
  })

  it('accepts an empty backup (a fresh install)', () => {
    const r = parseBackup(base())
    expect(r.ok && r.summary).toEqual({ cards: 0, uniqueCards: 0, packs: 0, binders: 0 })
  })
})
