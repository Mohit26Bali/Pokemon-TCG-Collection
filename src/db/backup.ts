import { allSets } from '../lib/sets'
import { getEffects, setEffects } from '../hooks/useEffectsSetting'
import { getTheme, setTheme, THEMES, type ThemeId } from '../hooks/useTheme'
import { db, SLOTS_PER_PAGE, type Binder, type OpenedPack, type OwnedCard } from './index'

/** One file holding everything the app keeps in this browser. */
export interface Backup {
  app: 'pack-vault'
  version: 1
  exportedAt: string
  collection: OwnedCard[]
  packs: OpenedPack[]
  binders: Binder[]
  settings: { theme: ThemeId; effects: boolean }
}

export interface BackupSummary {
  cards: number
  uniqueCards: number
  packs: number
  binders: number
}

export type ParseResult =
  | { ok: true; backup: Backup; summary: BackupSummary; notes: string[] }
  | { ok: false; error: string }

export const MAX_BACKUP_BYTES = 8 * 1024 * 1024

const KNOWN_SETS = new Set(allSets.map((s) => s.id))
const CARD_ID = /^[A-Za-z0-9]+-\S{1,30}$/

export function summarize(b: Pick<Backup, 'collection' | 'packs' | 'binders'>): BackupSummary {
  return {
    cards: b.collection.reduce((n, c) => n + c.count, 0),
    uniqueCards: b.collection.length,
    packs: b.packs.length,
    binders: b.binders.length,
  }
}

export async function exportBackup(): Promise<Backup> {
  const [collection, packs, binders] = await Promise.all([db.collection.toArray(), db.packs.toArray(), db.binders.toArray()])
  return {
    app: 'pack-vault',
    version: 1,
    exportedAt: new Date().toISOString(),
    collection,
    packs,
    binders,
    settings: { theme: getTheme(), effects: getEffects() },
  }
}

export function backupFileName(now = new Date()): string {
  return `pack-vault-backup-${now.toISOString().slice(0, 10)}.json`
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isDate = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v))
const isInt = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max

/**
 * Checks a backup file thoroughly before anything is touched. Cards from sets this version of the app does
 * not know are left out (and reported); binder slots that point at a card you do not own become empty, since
 * a binder can only hold owned cards.
 */
export function parseBackup(text: string): ParseResult {
  if (text.length > MAX_BACKUP_BYTES) return { ok: false, error: 'That file is too large to be a Pack Vault backup.' }
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, error: 'That file is not valid JSON, so it can’t be a Pack Vault backup.' }
  }
  if (!isObject(raw) || raw.app !== 'pack-vault') return { ok: false, error: 'That file is not a Pack Vault backup.' }
  if (raw.version !== 1) return { ok: false, error: `This backup is version ${String(raw.version)}, which this app can’t read.` }
  if (!Array.isArray(raw.collection) || !Array.isArray(raw.packs) || !Array.isArray(raw.binders)) {
    return { ok: false, error: 'The backup is missing its collection, packs or binders.' }
  }
  const notes: string[] = []

  const collection: OwnedCard[] = []
  let unknownSetCards = 0
  for (const [i, c] of raw.collection.entries()) {
    if (!isObject(c) || typeof c.cardId !== 'string' || !CARD_ID.test(c.cardId)) return { ok: false, error: `Collection entry ${i + 1} has an invalid card id.` }
    if (!isInt(c.count, 1, 10000)) return { ok: false, error: `Collection entry ${i + 1} (${c.cardId}) has an invalid count.` }
    if (!isDate(c.firstPulledAt)) return { ok: false, error: `Collection entry ${i + 1} (${c.cardId}) has an invalid date.` }
    const setId = c.cardId.split('-')[0]
    if (c.setId !== setId) return { ok: false, error: `Collection entry ${i + 1} (${c.cardId}) names the wrong set.` }
    if (!KNOWN_SETS.has(setId)) {
      unknownSetCards++
      continue
    }
    collection.push({ cardId: c.cardId, setId, count: c.count, firstPulledAt: c.firstPulledAt })
  }
  if (new Set(collection.map((c) => c.cardId)).size !== collection.length) return { ok: false, error: 'The backup lists the same card more than once.' }
  if (unknownSetCards) notes.push(`${unknownSetCards} card${unknownSetCards === 1 ? '' : 's'} from sets this app doesn’t have were left out.`)
  const owned = new Set(collection.map((c) => c.cardId))

  const packs: OpenedPack[] = []
  for (const [i, p] of raw.packs.entries()) {
    if (!isObject(p) || typeof p.setId !== 'string' || !isDate(p.openedAt)) return { ok: false, error: `Pack ${i + 1} in the history is invalid.` }
    if (!Array.isArray(p.cardIds) || p.cardIds.length > 20 || !p.cardIds.every((id) => typeof id === 'string' && CARD_ID.test(id))) {
      return { ok: false, error: `Pack ${i + 1} in the history has invalid cards.` }
    }
    packs.push({ setId: p.setId, openedAt: p.openedAt, cardIds: p.cardIds as string[] })
  }

  const binders: Binder[] = []
  let cleared = 0
  for (const [i, b] of raw.binders.entries()) {
    if (!isObject(b) || typeof b.name !== 'string' || !b.name.trim() || b.name.length > 40) return { ok: false, error: `Binder ${i + 1} has an invalid name.` }
    if (!isInt(b.pages, 1, 30)) return { ok: false, error: `Binder “${b.name}” has an invalid number of pages.` }
    if (!Array.isArray(b.slots) || b.slots.length !== b.pages * SLOTS_PER_PAGE) return { ok: false, error: `Binder “${b.name}” has the wrong number of slots.` }
    if (!b.slots.every((s) => s === null || (typeof s === 'string' && CARD_ID.test(s)))) return { ok: false, error: `Binder “${b.name}” has an invalid slot.` }
    if (!isDate(b.createdAt)) return { ok: false, error: `Binder “${b.name}” has an invalid date.` }
    const seen = new Set<string>()
    const slots = (b.slots as (string | null)[]).map((s) => {
      if (s !== null && (!owned.has(s) || seen.has(s))) {
        cleared++
        return null
      }
      if (s) seen.add(s)
      return s
    })
    binders.push({ ...(isInt(b.id, 1, 1e9) ? { id: b.id } : {}), name: b.name.trim(), pages: b.pages, slots, createdAt: b.createdAt })
  }
  if (cleared) notes.push(`${cleared} binder slot${cleared === 1 ? '' : 's'} pointed at cards that aren’t in the collection and were emptied.`)
  if (new Set(binders.map((b) => b.id).filter(Boolean)).size !== binders.filter((b) => b.id).length) return { ok: false, error: 'Two binders share the same id.' }

  const s = isObject(raw.settings) ? raw.settings : {}
  const theme = THEMES.some((t) => t.id === s.theme) ? (s.theme as ThemeId) : getTheme()
  const effects = typeof s.effects === 'boolean' ? s.effects : getEffects()

  const backup: Backup = { app: 'pack-vault', version: 1, exportedAt: isDate(raw.exportedAt) ? raw.exportedAt : new Date().toISOString(), collection, packs, binders, settings: { theme, effects } }
  return { ok: true, backup, summary: summarize(backup), notes }
}

/** Replaces everything in this browser with the backup, all or nothing. */
export async function importBackup(backup: Backup): Promise<void> {
  await db.transaction('rw', db.collection, db.packs, db.binders, async () => {
    await Promise.all([db.collection.clear(), db.packs.clear(), db.binders.clear()])
    await db.collection.bulkAdd(backup.collection)
    await db.packs.bulkAdd(backup.packs)
    await db.binders.bulkAdd(backup.binders)
  })
  setTheme(backup.settings.theme)
  setEffects(backup.settings.effects)
}
