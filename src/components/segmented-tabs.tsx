import { useState } from "react"

import { TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

/**
 * Tabs drawn as one control, with a foam pill that slides to the open tab. A
 * copy of the labels in the open style is clipped to the pill, so each label
 * turns dark exactly where the pill passes over it, with no crossfade.
 * Every tab is the same width, so the clip is a share of the row.
 */
export function SegmentedTabsList({
  value,
  items,
  className,
}: {
  value: string
  items: { value: string; label: string }[]
  className?: string
}) {
  const index = Math.max(0, items.findIndex((item) => item.value === value))
  const share = 100 / items.length
  // Arrow keys switch tabs as well. A pill that glides after every key press feels slow.
  const [instant, setInstant] = useState(false)

  return (
    <TabsList
      className={cn("relative w-full", className)}
      onKeyDown={() => setInstant(true)}
      onPointerDown={() => setInstant(false)}
    >
      {items.map((item) => (
        <TabsTrigger
          key={item.value}
          value={item.value}
          className="data-active:bg-transparent! data-active:shadow-none!"
        >
          {item.label}
        </TabsTrigger>
      ))}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-1 flex bg-foreground font-bold text-background",
          instant ? "transition-none" : "transition-[clip-path] duration-250 ease-in-out",
        )}
        style={{
          clipPath: `inset(0 ${100 - (index + 1) * share}% 0 ${index * share}% round calc(var(--radius-lg) - 4px))`,
        }}
      >
        {items.map((item) => (
          <span
            key={item.value}
            className="flex flex-1 items-center justify-center border border-transparent px-2 py-1 text-center leading-tight"
          >
            {item.label}
          </span>
        ))}
      </span>
    </TabsList>
  )
}
