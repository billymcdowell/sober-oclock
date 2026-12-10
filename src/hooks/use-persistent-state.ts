import { useEffect, useState } from "react"

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === null) return fallback
    const parsed: unknown = JSON.parse(raw)
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && fallback && typeof fallback === "object") {
      // Fill in any fields added since the value was saved.
      return { ...fallback, ...(parsed as object) } as T
    }
    return parsed as T
  } catch {
    return fallback
  }
}

/** `useState` that is saved to localStorage under `key` on this device. */
export function usePersistentState<T>(key: string, fallback: T | (() => T)) {
  const [value, setValue] = useState<T>(() =>
    read(key, typeof fallback === "function" ? (fallback as () => T)() : fallback),
  )

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Private mode or full storage: keep working without saving.
    }
  }, [key, value])

  return [value, setValue] as const
}
