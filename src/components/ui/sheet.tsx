import * as React from "react"
import { XIcon } from "lucide-react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** Drag this far down, or flick faster than this, and the sheet closes. */
const CLOSE_DISTANCE = 120
const CLOSE_SPEED = 0.5 // px per ms
/** A finger held still this long before lifting has stopped flicking. */
const FLICK_WINDOW = 100 // ms
/** Pulled up, the sheet gives a little, then less and less, and never passes this. */
const STRETCH = 40 // px

/** A sheet that slides up from the bottom, on Radix Dialog. */
function Sheet(props: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="sheet" {...props} />
}

function SheetContent({
  title,
  description,
  tall = false,
  onClose,
  className,
  bodyClassName,
  children,
  ref,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: Omit<React.ComponentProps<typeof DialogPrimitive.Content>, "title"> & {
  title: React.ReactNode
  description?: React.ReactNode
  /** Full height, for long lists such as the beer menu. */
  tall?: boolean
  /** Called when the sheet is dragged down far enough to close. */
  onClose: () => void
  bodyClassName?: string
}) {
  const contentRef = React.useRef<HTMLDivElement | null>(null)
  const drag = useDragToClose(contentRef, onClose)
  // Sheets open from plain buttons, not a Radix trigger, so remember what had
  // focus as the sheet opens and hand it back on close.
  const returnFocus = React.useRef<HTMLElement | null>(null)

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="sheet-overlay"
        className="fixed inset-0 z-50 bg-black/60 duration-300 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 data-closed:duration-200"
      />
      <DialogPrimitive.Content
        data-slot="sheet-content"
        ref={(node) => {
          contentRef.current = node
          if (typeof ref === "function") ref(node)
          else if (ref) ref.current = node
        }}
        // No description means no aria-describedby, rather than a warning.
        {...(description ? {} : { "aria-describedby": undefined })}
        onOpenAutoFocus={(event) => {
          // Runs before focus moves into the sheet, so this is still the opener.
          returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
          onOpenAutoFocus?.(event)
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event)
          if (event.defaultPrevented) return
          event.preventDefault()
          // preventScroll, so a focused row doesn't nudge the screens sideways.
          if (returnFocus.current?.isConnected) returnFocus.current.focus({ preventScroll: true })
        }}
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[calc(100dvh-env(safe-area-inset-top)-0.75rem)] w-full max-w-lg flex-col rounded-t-[1.75rem] bg-card text-card-foreground shadow-[0_-16px_48px_-12px_rgb(0_0_0/0.6)] outline-none",
          // One curve both ways: it starts fast, so a sheet flicked away keeps the flick's speed.
          "duration-300 ease-drawer data-open:animate-in data-open:slide-in-from-bottom data-closed:animate-out data-closed:slide-out-to-bottom data-closed:duration-200",
          tall && "h-[calc(100dvh-env(safe-area-inset-top)-0.75rem)]",
          className,
        )}
        {...props}
      >
        {/* The handle and header drag the sheet down. */}
        <div
          {...drag}
          className="shrink-0 cursor-grab touch-none px-5 pt-2.5 pb-4 select-none active:cursor-grabbing"
        >
          <div className="mx-auto h-1.5 w-10 rounded-full bg-foreground/30" aria-hidden="true" />
          <div className="mt-3 flex items-start gap-3">
            <div className="grid min-w-0 flex-1 gap-1 pt-1">
              <DialogPrimitive.Title className="text-2xl leading-tight font-extrabold tracking-[-0.01em] text-balance">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="text-muted-foreground text-pretty">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <DialogPrimitive.Close asChild>
              <Button variant="secondary" size="icon" className="-mr-1.5 shrink-0 rounded-full">
                <XIcon />
                <span className="sr-only">Close</span>
              </Button>
            </DialogPrimitive.Close>
          </div>
        </div>
        <div
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]",
            bodyClassName,
          )}
        >
          {children}
        </div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

/**
 * Pointer handlers that let the header pull the sheet down. Past the close
 * distance, or on a quick flick, it closes from where it was let go; otherwise
 * it springs back.
 */
function useDragToClose(sheetRef: React.RefObject<HTMLDivElement | null>, onClose: () => void) {
  const start = React.useRef<{ y: number; t: number; id: number } | null>(null)
  const last = React.useRef({ y: 0, t: 0, v: 0 })

  const move = (y: number) => {
    const sheet = sheetRef.current
    if (!sheet) return
    sheet.style.transition = "none"
    // Pulling up meets more resistance the further it goes, like a rubber band.
    const offset = y > 0 ? y : -STRETCH * (1 - 1 / (1 - y / (STRETCH * 2.5)))
    sheet.style.transform = `translate3d(0, ${offset}px, 0)`
  }

  const release = (dy: number, time: number) => {
    const sheet = sheetRef.current
    start.current = null
    if (!sheet) return
    const speed = time - last.current.t < FLICK_WINDOW ? last.current.v : 0
    if (dy > CLOSE_DISTANCE || (dy > 24 && speed > CLOSE_SPEED)) {
      // The exit animation starts from where the sheet is now.
      sheet.style.transition = ""
      onClose()
      return
    }
    sheet.style.transition = "transform 260ms cubic-bezier(0.32, 0.72, 0, 1)"
    sheet.style.transform = ""
  }

  return {
    onPointerDown: (event: React.PointerEvent<HTMLDivElement>) => {
      // A second finger mid-drag would make the sheet jump to it.
      if (start.current) return
      if (event.button !== 0 || (event.target as Element).closest("button, a, input")) return
      event.currentTarget.setPointerCapture(event.pointerId)
      start.current = { y: event.clientY, t: event.timeStamp, id: event.pointerId }
      last.current = { y: event.clientY, t: event.timeStamp, v: 0 }
    },
    onPointerMove: (event: React.PointerEvent<HTMLDivElement>) => {
      if (!start.current || event.pointerId !== start.current.id) return
      const dt = Math.max(1, event.timeStamp - last.current.t)
      last.current = { y: event.clientY, t: event.timeStamp, v: (event.clientY - last.current.y) / dt }
      move(event.clientY - start.current.y)
    },
    onPointerUp: (event: React.PointerEvent<HTMLDivElement>) => {
      if (!start.current || event.pointerId !== start.current.id) return
      release(event.clientY - start.current.y, event.timeStamp)
    },
    onPointerCancel: (event: React.PointerEvent<HTMLDivElement>) => {
      if (start.current && event.pointerId === start.current.id) release(0, event.timeStamp)
    },
  }
}

const SheetClose = DialogPrimitive.Close

export { Sheet, SheetClose, SheetContent }
