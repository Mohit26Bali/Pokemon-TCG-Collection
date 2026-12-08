import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { THEMES } from '../hooks/useTheme'

const css = readFileSync('src/index.css', 'utf8')
const REQUIRED = ['--color-accent', '--color-tile', '--color-glow-a', '--color-glow-b', '--color-glow-c']

// WCAG relative luminance contrast of two #rrggbb colours.
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('colour themes', () => {
  it('defaults to yellow, and yellow is the base theme in the stylesheet', () => {
    expect(THEMES[0].id).toBe('yellow')
    expect(css).toMatch(/--color-accent:\s*#ffc800/i)
  })

  it('defines every colour for each of the other themes', () => {
    for (const t of THEMES.slice(1)) {
      const block = css.match(new RegExp(String.raw`:root\[data-theme='${t.id}'\]\s*\{([^}]*)\}`))?.[1]
      expect(block, t.id).toBeDefined()
      for (const v of REQUIRED) expect(block, `${t.id} ${v}`).toContain(v)
    }
  })

  it('has a swatch that matches each theme accent', () => {
    const accents: Record<string, string> = { yellow: css.match(/--color-accent:\s*(#[0-9a-f]{6})/i)![1] }
    for (const t of THEMES.slice(1)) {
      accents[t.id] = css.match(new RegExp(String.raw`data-theme='${t.id}'\]\s*\{[^}]*--color-accent:\s*(#[0-9a-f]{6})`, 'i'))![1]
    }
    for (const t of THEMES) expect(t.swatch.toLowerCase(), t.id).toBe(accents[t.id].toLowerCase())
  })

  it('keeps every accent readable as text on the raised panel and under black button text', () => {
    for (const t of THEMES) {
      expect(contrast(t.swatch, '#16161e'), `${t.id} on panel`).toBeGreaterThanOrEqual(4.5)
      expect(contrast(t.swatch, '#000000'), `${t.id} under black button text`).toBeGreaterThanOrEqual(4.5)
    }
  })
})
