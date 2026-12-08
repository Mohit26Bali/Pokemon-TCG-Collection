export interface RarityStyle {
  tier: number // 0 plain ... 6 biggest reveal
  label: string
  color: string // CSS variable
}

const STYLES: Record<string, RarityStyle> = {
  Common: { tier: 0, label: 'Common', color: 'var(--color-r-common)' },
  Uncommon: { tier: 0, label: 'Uncommon', color: 'var(--color-r-common)' },
  Energy: { tier: 0, label: 'Energy', color: 'var(--color-r-common)' },
  Unrated: { tier: 0, label: 'Unrated', color: 'var(--color-r-common)' },
  'Rare Holo': { tier: 3, label: 'Rare Holo', color: 'var(--color-r-holo)' },
  'Classic Collection': { tier: 1, label: 'Classic Collection', color: 'var(--color-r-common)' },
  'Rare Holo V': { tier: 3, label: 'Rare Holo V', color: 'var(--color-r-v)' },
  'Rare Ultra': { tier: 3, label: 'Rare Ultra', color: 'var(--color-r-ultra)' },
  'Rare Prism Star': { tier: 3, label: 'Rare Prism Star', color: 'var(--color-r-prism)' },
  'Rare Prime': { tier: 3, label: 'Rare Prime', color: 'var(--color-r-prime)' },
  LEGEND: { tier: 4, label: 'LEGEND', color: 'var(--color-r-legend)' },
  'Rare Holo LV.X': { tier: 4, label: 'Rare Holo LV.X', color: 'var(--color-r-lvx)' },
  'Rare ACE': { tier: 3, label: 'Rare ACE', color: 'var(--color-r-rare-ace)' },
  'Rare BREAK': { tier: 4, label: 'Rare BREAK', color: 'var(--color-r-break)' },
  'Rare Holo GX': { tier: 4, label: 'Rare Holo GX', color: 'var(--color-r-gx)' },
  'Rare Shiny GX': { tier: 5, label: 'Rare Shiny GX', color: 'var(--color-r-shiny-gx)' },
  'Rare Holo VMAX': { tier: 4, label: 'Rare Holo VMAX', color: 'var(--color-r-vmax)' },
  'Rare Holo VSTAR': { tier: 4, label: 'Rare Holo VSTAR', color: 'var(--color-r-vstar)' },
  'Radiant Rare': { tier: 4, label: 'Radiant Rare', color: 'var(--color-r-radiant)' },
  'Rare Shiny': { tier: 4, label: 'Rare Shiny', color: 'var(--color-r-shiny)' },
  'Trainer Gallery Rare Holo': { tier: 4, label: 'Trainer Gallery', color: 'var(--color-r-tg)' },
  'Rare Rainbow': { tier: 5, label: 'Rare Rainbow', color: 'var(--color-r-rainbow)' },
  'Amazing Rare': { tier: 5, label: 'Amazing Rare', color: 'var(--color-r-amazing)' },
  'ACE SPEC Rare': { tier: 3, label: 'ACE SPEC Rare', color: 'var(--color-r-ace)' },
  'Shiny Rare': { tier: 4, label: 'Shiny Rare', color: 'var(--color-r-shiny)' },
  'Shiny Ultra Rare': { tier: 5, label: 'Shiny Ultra Rare', color: 'var(--color-r-shiny-ultra)' },
  'Hyper Rare': { tier: 5, label: 'Hyper Rare', color: 'var(--color-r-hyper)' },
  'Black White Rare': { tier: 6, label: 'Black White Rare', color: 'var(--color-r-bw)' },
  'Rare Holo EX': { tier: 4, label: 'Rare Holo EX', color: 'var(--color-r-holo-ex)' },
  'Rare Holo Star': { tier: 5, label: 'Rare Holo Star', color: 'var(--color-r-star)' },
  'Rare Shining': { tier: 5, label: 'Rare Shining', color: 'var(--color-r-shining)' },
  'Rare Secret': { tier: 5, label: 'Rare Secret', color: 'var(--color-r-special)' },
  Promo: { tier: 1, label: 'Promo', color: 'var(--color-r-rare)' },
  Rare: { tier: 1, label: 'Rare', color: 'var(--color-r-rare)' },
  'Double Rare': { tier: 2, label: 'Double Rare', color: 'var(--color-r-double)' },
  'Ultra Rare': { tier: 3, label: 'Ultra Rare', color: 'var(--color-r-ultra)' },
  'Illustration Rare': { tier: 4, label: 'Illustration Rare', color: 'var(--color-r-illustration)' },
  'Mega Attack Rare': { tier: 4, label: 'Mega Attack Rare', color: 'var(--color-r-mega-attack)' },
  'Special Illustration Rare': { tier: 5, label: 'Special Illustration', color: 'var(--color-r-special)' },
  'Pikachu Rare': { tier: 3, label: 'Pikachu Rare', color: 'var(--color-r-pikachu)' },
  'Futuristic Rare': { tier: 5, label: 'Futuristic Rare', color: 'var(--color-r-futuristic)' },
  'Mega Hyper Rare': { tier: 6, label: 'Mega Hyper Rare', color: 'var(--color-r-mega)' },
  'RGB Rare': { tier: 6, label: 'RGB Rare', color: 'var(--color-r-rgb)' },
}

export function rarityStyle(rarity: string): RarityStyle {
  return STYLES[rarity] ?? { tier: 0, label: rarity, color: 'var(--color-r-common)' }
}

export const RARITY_ORDER = Object.keys(STYLES).sort((a, b) => STYLES[a].tier - STYLES[b].tier)

export function isKnownRarity(rarity: string): boolean {
  return rarity in STYLES
}
