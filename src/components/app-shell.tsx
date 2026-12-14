import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react"
import { Plus, type LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export interface Screen {
  id: string
  label: string
  icon: LucideIcon
  content: React.ReactNode
}

export interface AppShellHandle {
  /** Slide to a screen by its id. */
  go: (id: string) => void
}

const smooth = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"

const clamp = (i: number, count: number) => Math.min(count - 1, Math.max(0, i))

/**
 * A native-style app frame: screens side by side that swipe left and right,
 * and a bottom tab bar. The add button sits in the middle of the bar and opens
 * a sheet rather than a screen.
 */
export function AppShell({
  screens,
  onAdd,
  ref,
}: {
  screens: Screen[]
  onAdd: () => void
  ref?: React.Ref<AppShellHandle>
}) {
  const pagerRef = useRef<HTMLDivElement>(null)
  const [initial] = useState(() => clamp(screens.findIndex((s) => `#${s.id}` === location.hash), screens.length))
  // The tab lights up as soon as a screen is more than half in view; the
  // screen only takes focus and touches once the swipe settles.
  const [active, setActive] = useState(initial)
  const [settled, setSettled] = useState(initial)
  const activeRef = useRef(initial)
  // While a tab tap slides past other screens, ignore them.
  const steering = useRef(false)

  // Open on the screen named in the URL, without sliding to it.
  useLayoutEffect(() => {
    const pager = pagerRef.current!
    pager.scrollLeft = initial * pager.clientWidth
  }, [initial])

  useEffect(() => {
    const pager = pagerRef.current!
    let frame = 0
    let idle = 0
    const indexNow = () => clamp(Math.round(pager.scrollLeft / pager.clientWidth), screens.length)
    const settle = () => {
      window.clearTimeout(idle)
      steering.current = false
      const i = indexNow()
      activeRef.current = i
      setActive(i)
      setSettled(i)
    }
    const onScroll = () => {
      // Safari has no scrollend yet, so a pause in scrolling counts as the end.
      window.clearTimeout(idle)
      idle = window.setTimeout(settle, 140)
      if (steering.current || frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        if (steering.current) return
        activeRef.current = indexNow()
        setActive(activeRef.current)
      })
    }
    // Keep the same screen in view when the window resizes or the phone turns.
    const resize = new ResizeObserver(() => {
      pager.scrollTo({ left: activeRef.current * pager.clientWidth, behavior: "instant" })
    })
    pager.addEventListener("scroll", onScroll, { passive: true })
    pager.addEventListener("scrollend", settle)
    resize.observe(pager)
    return () => {
      pager.removeEventListener("scroll", onScroll)
      pager.removeEventListener("scrollend", settle)
      resize.disconnect()
      cancelAnimationFrame(frame)
      window.clearTimeout(idle)
    }
  }, [screens.length])

  // The URL names the screen, so a reload or a home-screen launch comes back to it.
  const id = screens[settled].id
  useEffect(() => {
    const hash = settled === 0 ? "" : `#${id}`
    if (location.hash !== hash) history.replaceState(history.state, "", `${location.pathname}${location.search}${hash}`)
  }, [id, settled])

  const go = (index: number) => {
    const pager = pagerRef.current!
    if (index === activeRef.current) {
      // Tapping the open tab again goes back to the top of its screen.
      pager.children[index]?.scrollTo({ top: 0, behavior: smooth() })
      return
    }
    steering.current = true
    activeRef.current = index
    setActive(index)
    pager.scrollTo({ left: index * pager.clientWidth, behavior: smooth() })
  }

  useImperativeHandle(ref, () => ({
    go: (screenId: string) => {
      const index = screens.findIndex((s) => s.id === screenId)
      if (index !== -1) go(index)
    },
  }))

  const tabs = screens.map((screen, index) => ({ screen, index }))
  const middle = Math.ceil(tabs.length / 2)

  return (
    <div className="fixed inset-0 flex flex-col">
      {/* Content scrolls under the status bar on a notched phone; this keeps it legible. */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 h-[env(safe-area-inset-top)] bg-background" />

      <div
        ref={pagerRef}
        className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {screens.map((screen, index) => (
          <section
            key={screen.id}
            id={`screen-${screen.id}`}
            aria-labelledby={`${screen.id}-title`}
            inert={index !== settled}
            className="h-full w-full shrink-0 snap-start snap-always overflow-y-auto overscroll-y-contain"
          >
            <div className="mx-auto w-full max-w-lg pt-[calc(env(safe-area-inset-top)+1.25rem)] pr-[max(1.25rem,env(safe-area-inset-right))] pb-10 pl-[max(1.25rem,env(safe-area-inset-left))]">
              {screen.content}
            </div>
          </section>
        ))}
      </div>

      <nav
        aria-label="Screens"
        className="relative z-10 shrink-0 border-t border-border bg-card pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {tabs.slice(0, middle).map(({ screen, index }) => (
            <Tab key={screen.id} screen={screen} on={index === active} onClick={() => go(index)} />
          ))}
          <li>
            <button
              type="button"
              onClick={onAdd}
              aria-haspopup="dialog"
              className="group flex w-full touch-manipulation flex-col items-center gap-1 pt-2.5 pb-2 outline-none select-none"
            >
              <span className="grid h-8 w-14 place-items-center rounded-full bg-primary text-primary-foreground transition-[scale,background-color] duration-150 ease-out group-hover:bg-[color-mix(in_oklch,var(--primary),white_14%)] group-focus-visible:ring-3 group-focus-visible:ring-ring/60 group-active:scale-95">
                <Plus className="size-6" strokeWidth={2.5} aria-hidden="true" />
              </span>
              <span className="text-base leading-tight font-bold text-primary">Add</span>
            </button>
          </li>
          {tabs.slice(middle).map(({ screen, index }) => (
            <Tab key={screen.id} screen={screen} on={index === active} onClick={() => go(index)} />
          ))}
        </ul>
      </nav>
    </div>
  )
}

function Tab({ screen, on, onClick }: { screen: Screen; on: boolean; onClick: () => void }) {
  const Icon = screen.icon
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-current={on ? "page" : undefined}
        aria-controls={`screen-${screen.id}`}
        className="group flex w-full touch-manipulation flex-col items-center gap-1 pt-2.5 pb-2 outline-none select-none"
      >
        <span className="relative grid h-8 w-14 place-items-center rounded-full group-focus-visible:ring-3 group-focus-visible:ring-ring/60">
          {/* The foam pill grows in under the tab that's open. Tabs change tens of
              times a night, so it's quick, and the icon and label change with it.
              Tailwind's scale-x sets the scale property, not transform. */}
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-0 rounded-full bg-foreground transition-[scale,opacity] duration-200 ease-out",
              on ? "scale-x-100 opacity-100" : "scale-x-50 opacity-0 group-hover:scale-x-100 group-hover:bg-muted group-hover:opacity-100",
            )}
          />
          <Icon
            className={cn("relative size-5.5 transition-colors duration-200 ease-out", on ? "text-background" : "text-muted-foreground")}
            aria-hidden="true"
          />
        </span>
        <span
          className={cn(
            "text-base leading-tight font-semibold transition-colors duration-200 ease-out",
            on ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {screen.label}
        </span>
      </button>
    </li>
  )
}

/**
 * A screen's large title, with an optional line under it and a control beside
 * it. Level 2 is for a section of the desktop layout, under the app's name.
 */
export function ScreenHeader({
  id,
  title,
  subtitle,
  action,
  level = 1,
}: {
  id: string
  title: React.ReactNode
  subtitle?: React.ReactNode
  action?: React.ReactNode
  level?: 1 | 2
}) {
  const Heading = level === 1 ? "h1" : "h2"
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <Heading
          id={id}
          // The size goes first: cn drops a line height that comes before a font size.
          className={cn(level === 1 ? "text-[2.25rem]" : "text-[2rem]", "leading-[1.1] font-extrabold tracking-[-0.02em]")}
        >
          {title}
        </Heading>
        {subtitle ? <p className="mt-1 text-muted-foreground text-pretty tabular">{subtitle}</p> : null}
      </div>
      {action}
    </header>
  )
}
