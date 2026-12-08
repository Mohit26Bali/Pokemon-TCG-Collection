import { rarityStyle } from '../lib/rarity'

export function RarityBadge({ rarity }: { rarity: string }) {
  const s = rarityStyle(rarity)
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium"
      style={{ borderColor: s.color, color: s.color }}
    >
      <span className="size-1.5 rounded-full" style={{ background: s.color }} aria-hidden />
      {s.label}
    </span>
  )
}
