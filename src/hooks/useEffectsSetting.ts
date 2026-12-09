import { useSyncExternalStore } from 'react'

const KEY = 'pack-vault:effects'
const listeners = new Set<() => void>()

const read = () => localStorage.getItem(KEY) !== 'off'

/** Whether rarity effects are switched on (they are by default). */
export const getEffects = read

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
