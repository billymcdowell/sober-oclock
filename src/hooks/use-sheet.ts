import { useCallback, useEffect, useRef, useState } from "react"

/**
 * Open sheets, oldest first. Each one adds a history entry, so the back button
 * or an Android back swipe closes the top sheet instead of leaving the app.
 */
const stack: { close: () => void }[] = []
let listening = false

/** How many sheets the current history entry says are open. */
const depthNow = () => {
  const depth = (history.state as { sheetDepth?: unknown } | null)?.sheetDepth
  return typeof depth === "number" ? depth : 0
}

function listen() {
  if (listening) return
  listening = true
  // A reload keeps the history entry but not the open sheet.
  if (depthNow() > 0) history.replaceState({ ...history.state, sheetDepth: 0 }, "")
  window.addEventListener("popstate", () => {
    const depth = depthNow()
    while (stack.length > depth) stack.pop()!.close()
  })
}

/** Open state for a sheet, kept in step with the browser history. */
export function useSheet(): [open: boolean, setOpen: (open: boolean) => void] {
  const [open, setOpenState] = useState(false)
  const entry = useRef<{ close: () => void } | null>(null)

  const setOpen = useCallback((next: boolean) => {
    if (next) {
      if (entry.current) return
      listen()
      const self = {
        close: () => {
          entry.current = null
          setOpenState(false)
        },
      }
      entry.current = self
      stack.push(self)
      history.pushState({ ...history.state, sheetDepth: stack.length }, "")
      setOpenState(true)
      return
    }
    const self = entry.current
    if (!self) return
    const index = stack.indexOf(self)
    if (index === -1) return self.close()
    // Closing a sheet closes any opened on top of it, and takes their entries off the history.
    const closing = stack.splice(index)
    for (const sheet of closing.reverse()) sheet.close()
    history.go(-closing.length)
  }, [])

  useEffect(
    () => () => {
      const self = entry.current
      if (self && stack.includes(self)) stack.splice(stack.indexOf(self), 1)
    },
    [],
  )

  return [open, setOpen]
}
