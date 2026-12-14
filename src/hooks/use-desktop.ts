import { useSyncExternalStore } from "react"

/**
 * Wide and tall enough for the desktop layout: the answer in a side panel,
 * everything else beside it. A phone turned sideways is wide but short, so it
 * keeps the phone layout.
 */
export const DESKTOP_QUERY = "(min-width: 56rem) and (min-height: 32rem)"

let query: MediaQueryList | null = null
const desktopQuery = () => (query ??= window.matchMedia(DESKTOP_QUERY))

const subscribe = (onChange: () => void) => {
  const q = desktopQuery()
  q.addEventListener("change", onChange)
  return () => q.removeEventListener("change", onChange)
}

/** Whether the window is wide enough for the desktop layout, kept up to date as it resizes. */
export function useDesktop() {
  return useSyncExternalStore(subscribe, () => desktopQuery().matches)
}
