import type { Card, CardSet } from './sets'
import { pickWeighted, type Rng } from './rng'

/** One slot in a booster: which rarities can fill it, and how likely each is. */
export type Slot = Readonly<Record<string, number>>

/**
 * Five-card layout used for every set for now. Nothing past the first two slots is guaranteed:
 * a pack can be all Commons and Uncommons (about 1 in 4), and big hits are rare.
 * Odds are a sensible approximation, not official pull rates — tune them here.
 */
export const PACK_SLOTS: readonly Slot[] = [
  { Common: 1 },
  { Common: 1 },
  // Slot 3: an Uncommon or Common, with the odd basic Energy in sets that print them.
  { Uncommon: 55, Common: 38, Energy: 7 },
  // Slot 4: usually an Uncommon, sometimes a Rare, rarely better.
  {
    Common: 20,
    Uncommon: 55,
    Rare: 20,
    'Rare Holo': 8,
    'Double Rare': 4,
    'Ultra Rare': 1,
    'Rare Ultra': 1,
    'Rare Holo V': 2,
    'Rare Holo GX': 1.5,
    'Rare Holo EX': 1.5,
    'Rare BREAK': 1,
    'Rare ACE': 1,
    'Rare Prism Star': 1,
    'Pikachu Rare': 3,
    'Mega Attack Rare': 1,
    'ACE SPEC Rare': 1,
    'Shiny Rare': 2,
    'Rare Shiny': 2,
  },
  // Slot 5: the best chance of a hit, but still often a plain card.
  {
    Common: 15,
    Uncommon: 20,
    Rare: 34,
    'Double Rare': 13,
    'Ultra Rare': 8,
    'Illustration Rare': 6,
    'Special Illustration Rare': 3.5,
    'Mega Hyper Rare': 0.5,
    'Pikachu Rare': 8,
    'Mega Attack Rare': 4,
    'ACE SPEC Rare': 2,
    'Shiny Rare': 4,
    'Shiny Ultra Rare': 0.6,
    'Hyper Rare': 2,
    'Black White Rare': 0.3,
    'Futuristic Rare': 1.2,
    'RGB Rare': 0.3,
    // Sword & Shield era
    'Rare Holo': 14,
    'Rare Holo V': 7,
    'Rare Holo GX': 8,
    'Rare Holo EX': 7,
    'Rare BREAK': 3,
    'Rare ACE': 2,
    'Rare Shining': 1.5,
    'Rare Prism Star': 2,
    'Rare Shiny GX': 1.2,
    'Rare Holo VMAX': 2.5,
    'Rare Holo VSTAR': 1.5,
    'Rare Ultra': 5,
    'Rare Rainbow': 2,
    'Rare Secret': 1.5,
    'Rare Shiny': 3,
    'Radiant Rare': 2,
    'Amazing Rare': 1.5,
    'Trainer Gallery Rare Holo': 3,
  },
]

/**
 * Older sets (Base, Jungle, ...) use Rare / Rare Holo and print basic Energy. They get their own
 * layout so a Rare Holo can actually be pulled; a holo is roughly one rare slot in three.
 */
export const VINTAGE_PACK_SLOTS: readonly Slot[] = [
  { Common: 1 },
  { Common: 1 },
  { Uncommon: 60, Common: 40 },
  { Common: 30, Uncommon: 30, Energy: 25, Rare: 15 },
  {
    Common: 10,
    Uncommon: 15,
    Rare: 38.5,
    'Rare Holo': 30,
    'Rare Holo EX': 3,
    'Rare Holo Star': 1.2,
    'Rare Holo LV.X': 3,
    'Rare Prime': 4,
    LEGEND: 2,
    'Rare Secret': 0.8,
    'Rare Shining': 1.5,
  },
]

/** Rarities that only appear in the older sets, which use the vintage layout. */
const VINTAGE_RARITIES = new Set([
  'Common',
  'Uncommon',
  'Rare',
  'Rare Holo',
  'Rare Holo EX',
  'Rare Holo Star',
  'Rare Holo LV.X',
  'Rare Prime',
  'LEGEND',
  'Rare Secret',
  'Rare Shining',
  'Energy',
])

/**
 * Picks the slot layout that fits a set's rarities: the vintage layout only for sets made entirely of
 * vintage rarities (Base to EX). A modern set also has "Rare Holo", so that alone is not enough.
 */
export function slotsFor(set: Pick<CardSet, 'cards'>): readonly Slot[] {
  const isVintage = set.cards.some((c) => c.rarity === 'Rare Holo') && set.cards.every((c) => VINTAGE_RARITIES.has(c.rarity))
  return isVintage ? VINTAGE_PACK_SLOTS : PACK_SLOTS
}

/**
 * Chance that the fourth card of a pack comes from the set's gallery or vault instead of the normal odds,
 * for sets that have one (Trainer Gallery, Galarian Gallery, Shiny Vault). Real packs work the same way:
 * the gallery card takes the place of a regular slot.
 */
export const BONUS_RATE = 0.25
const BONUS_SLOT = 3

/** The cards a pack draws from. `bonus` holds the gallery or vault cards, kept apart from the main rarity pools. */
export type PackSource = Pick<CardSet, 'cards'> & { bonus?: readonly Card[] }

export function generatePack(set: PackSource, rng: Rng, slots: readonly Slot[] = slotsFor(set)): Card[] {
  const byRarity = new Map<string, Card[]>()
  for (const c of set.cards) byRarity.set(c.rarity, [...(byRarity.get(c.rarity) ?? []), c])
  if (byRarity.size === 0) throw new Error('Set has no cards')

  const pack: Card[] = []
  const taken = new Set<string>()

  for (const [index, slot] of slots.entries()) {
    // Sets with a gallery or vault sometimes swap this slot for one of its cards.
    if (index === BONUS_SLOT && set.bonus?.length && rng() < BONUS_RATE) {
      const bonus = set.bonus.filter((c) => !taken.has(c.id))
      if (bonus.length) {
        const card = bonus[Math.floor(rng() * bonus.length)]
        taken.add(card.id)
        pack.push(card)
        continue
      }
    }
    // Only rarities that still have an unused card can be drawn for this slot.
    const options = Object.entries(slot)
      .filter(([r]) => (byRarity.get(r) ?? []).some((c) => !taken.has(c.id)))
      .map(([r, weight]) => ({ value: r, weight }))
    // A set missing every rarity in the slot falls back to any unused card.
    const pool = options.length
      ? (byRarity.get(pickWeighted(options, rng)) ?? []).filter((c) => !taken.has(c.id))
      : set.cards.filter((c) => !taken.has(c.id))
    if (pool.length === 0) break
    const card = pool[Math.floor(rng() * pool.length)]
    taken.add(card.id)
    pack.push(card)
  }
  return pack
}
