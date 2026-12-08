export interface RarityStyle {
  tier: number // 0 plain ... 6 biggest reveal
  label: string
  color: string // CSS variable
}

const STYLES: Record<string, RarityStyle> = {
  Common: { tier: 0, label: 'Common', color: 'var(--color-r-common)' },
  Uncommon: { tier: 0, label: 'Uncommon', color: 'var(--color-r-common)' },
  Rare: { tier: 1, label: 'Rare', color: 'var(--color-r-rare)' },
  'Double Rare': { tier: 2, label: 'Double Rare', color: 'var(--color-r-double)' },
  'Ultra Rare': { tier: 3, label: 'Ultra Rare', color: 'var(--color-r-ultra)' },
  'Illustration Rare': { tier: 4, label: 'Illustration Rare', color: 'var(--color-r-illustration)' },
  'Special Illustration Rare': { tier: 5, label: 'Special Illustration', color: 'var(--color-r-special)' },
  'Mega Hyper Rare': { tier: 6, label: 'Mega Hyper Rare', color: 'var(--color-r-mega)' },
}

export function rarityStyle(rarity: string): RarityStyle {
  return STYLES[rarity] ?? { tier: 0, label: rarity, color: 'var(--color-r-common)' }
}

export const RARITY_ORDER = Object.keys(STYLES)
