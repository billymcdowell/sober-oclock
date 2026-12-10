import { useEffect, useState } from "react"
import { ChevronUp } from "lucide-react"

import { formatDuration, type BacResult } from "@/lib/bac"
import { TIERS } from "@/lib/tiers"

/** A bar pinned to the bottom of small screens so the answer is always in view. */
export function MobileSummary({ result, onShow }: { result: BacResult; onShow: () => void }) {
  const resultsInView = useInView("results")
  if (resultsInView) return null
  if (result.bac === null || result.tier === null || result.ingestedMl === 0) return null
  const tier = TIERS[result.tier]
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-[max(0.75rem,env(safe-area-inset-left))] pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden animate-in slide-in-from-bottom-4 fade-in">
      <button
        type="button"
        onClick={onShow}
        className="mx-auto flex min-h-14 w-full max-w-xl touch-manipulation items-center gap-3 rounded-2xl border border-border bg-popover/90 px-4 py-3 text-left shadow-2xl backdrop-blur-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="size-2.5 shrink-0 rounded-full" style={{ background: tier.color }} aria-hidden="true" />
        <span className="font-display text-2xl font-bold tabular">{result.bac.toFixed(3)}%</span>
        <span className="min-w-0 flex-1 truncate text-muted-foreground">
          {result.minutesToLimit! > 0 ? (
            <>
              Drive in <strong className="text-foreground">{formatDuration(result.minutesToLimit!)}</strong>
            </>
          ) : (
            tier.label
          )}
        </span>
        <ChevronUp className="size-5 text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">Show results</span>
      </button>
    </div>
  )
}

/** Whether the element with this id is at least partly on screen. */
function useInView(id: string) {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = document.getElementById(id)
    if (!el || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.15 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [id])
  return inView
}
