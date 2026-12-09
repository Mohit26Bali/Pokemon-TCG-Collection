import { useSyncExternalStore } from 'react'

export const THEMES = [
  { id: 'yellow', label: 'Electric Yellow', swatch: '#ffc800' },
  { id: 'red', label: 'Poké Ball Red', swatch: '#ff4545' },
  { id: 'blue', label: 'Ocean Blue', swatch: '#4d8dff' },
  { id: 'magenta', label: 'Magenta', swatch: '#e040e0' },
] as const

export type ThemeId = (typeof THEMES)[number]['id']

const KEY = 'pack-vault:theme'
const DEFAULT: ThemeId = 'yellow'
const listeners = new Set<() => void>()

function read(): ThemeId {
  const saved = localStorage.getItem(KEY)
  return THEMES.some((t) => t.id === saved) ? (saved as ThemeId) : DEFAULT
}

export const getTheme = read

export function setTheme(id: ThemeId) {
  localStorage.setItem(KEY, id)
  document.documentElement.dataset.theme = id
  listeners.forEach((l) => l())
}

/** The current colour theme. The saved choice is applied before first paint by a script in index.html. */
export function useTheme(): ThemeId {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    read,
    () => DEFAULT,
  )
}
