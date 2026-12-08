import { useSyncExternalStore } from 'react'

const KEY = 'pack-vault:effects'
const listeners = new Set<() => void>()

const read = () => localStorage.getItem(KEY) !== 'off'

export function setEffects(on: boolean) {
  localStorage.setItem(KEY, on ? 'on' : 'off')
  listeners.forEach((l) => l())
}

/** True when the user wants rarity effects. The OS reduce-motion setting is checked separately in CSS. */
export function useEffectsSetting(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    read,
    () => true,
  )
}
