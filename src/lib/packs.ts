import type { Card, CardSet } from './sets'
import { pickWeighted, type Rng } from './rng'

/** One slot in a booster: which rarities can fill it, and the relative weight of each. */
export type Slot = Readonly<Record<string, number>>

/**
 * A slot with exact per-pack chances for its big hits. Each `hits` entry is the chance, in percent, that the
 * pack gets that rarity here (so the numbers can be set straight from published pull rates); a set that lacks
 * a rarity simply never rolls it. When no hit lands, the card is drawn from `base` by relative weight.
 */
export interface HitSlot {
  readonly hits: Readonly<Record<string, number>>
  readonly base: Slot
}

export type AnySlot = Slot | HitSlot

export function isHitSlot(slot: AnySlot): slot is HitSlot {
  return 'hits' in slot && 'base' in slot && typeof slot.hits === 'object'
}

/** Every rarity a slot can produce. */
export function rarityKeys(slot: AnySlot): string[] {
  return isHitSlot(slot) ? [...Object.keys(slot.hits), ...Object.keys(slot.base)] : Object.keys(slot)
}

/**
 * Five-card layout used for every set for now. Nothing past the first two slots is guaranteed:
 * a pack can be all Commons and Uncommons (about 1 in 4), and big hits are rare.
 * Odds are a sensible approximation, not official pull rates — tune them here.
 */
export const PACK_SLOTS: readonly AnySlot[] = [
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
  // Slot 5: the hit slot. The five big hits use exact per-pack chances (community-measured modern rates);
  // otherwise a plain card, or one of the era-specific rarities, by relative weight.
  {
    hits: {
      'Double Rare': 20, // ex and Mega ex: about 1 pack in 5
      'Illustration Rare': 10.5, // about 1 in 9 to 10
      'Ultra Rare': 8.5, // about 1 in 12
      'Special Illustration Rare': 1.25, // about 1 in 80
      'Hyper Rare': 0.4, // 1 in 130 to 1,000+ depending on the set
      'Mega Hyper Rare': 0.4,
    },
    base: {
      Common: 15,
      Uncommon: 20,
      Rare: 34,
      'Pikachu Rare': 8,
      'Mega Attack Rare': 4,
      'ACE SPEC Rare': 2,
      'Shiny Rare': 4,
      'Shiny Ultra Rare': 0.6,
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
  },
]

/**
 * Older sets (Base, Jungle, ...) use Rare / Rare Holo and print basic Energy. They get their own
 * layout so a Rare Holo can actually be pulled; a holo is roughly one rare slot in three.
 */
export const VINTAGE_PACK_SLOTS: readonly AnySlot[] = [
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
export function slotsFor(set: Pick<CardSet, 'cards'>): readonly AnySlot[] {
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

export function generatePack(set: PackSource, rng: Rng, slots: readonly AnySlot[] = slotsFor(set)): Card[] {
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
    const available = (r: string) => (byRarity.get(r) ?? []).some((c) => !taken.has(c.id))
    let weights: Slot = isHitSlot(slot) ? slot.base : slot
    if (isHitSlot(slot)) {
      // One roll decides the hit. Rarities the set does not have are skipped, so their share goes to the base.
      const possible = Object.entries(slot.hits).filter(([r]) => available(r))
      if (possible.length) {
        let roll = rng() * 100
        for (const [r, percent] of possible) {
          roll -= percent
          if (roll < 0) {
            weights = { [r]: 1 }
            break
          }
        }
      }
    }
    // Only rarities that still have an unused card can be drawn for this slot.
    const options = Object.entries(weights)
      .filter(([r]) => available(r))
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
