import { createJSONStorage, type PersistStorage } from 'zustand/middleware'

/**
 * localStorage is not always there: private windows, browsers set to block
 * site data, and non-browser environments all throw on access rather than
 * returning null. Persistence is a convenience here — a demo surviving a
 * refresh — so a failure falls back to memory instead of breaking the app.
 */
function safeStorage(): Storage {
  try {
    const probe = '__hrada_probe__'
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return window.localStorage
  } catch {
    const memory = new Map<string, string>()
    return {
      get length() {
        return memory.size
      },
      clear: () => memory.clear(),
      getItem: (key) => memory.get(key) ?? null,
      key: (index) => [...memory.keys()][index] ?? null,
      removeItem: (key) => void memory.delete(key),
      setItem: (key, value) => void memory.set(key, value),
    }
  }
}

export function persistedStorage<T>(): PersistStorage<T> | undefined {
  return createJSONStorage<T>(safeStorage)
}

/**
 * A persist `merge` that takes a saved field only when it still has the right
 * shape. Storage can hold an older version, or anything someone typed into it.
 */
export function restoreWhenValid<S>(checks: Partial<Record<keyof S, (value: unknown) => boolean>>) {
  return (saved: unknown, current: S): S => {
    const next = { ...current }
    for (const key of Object.keys(checks) as (keyof S)[]) {
      const value = (saved as Partial<S> | null | undefined)?.[key]
      if (value !== undefined && checks[key]!(value)) next[key] = value as S[keyof S]
    }
    return next
  }
}

export const isRecord = (value: unknown) =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
