import { useEffect, useMemo, useRef, useState } from "react"

import {
  bacAtHours,
  calcAlcoholRemainingFromBac,
  calcBac,
  DRIVING_LIMIT,
  METABOLIC_REMOVAL_RATE_MLPH,
} from "@/lib/bac"
import { formatClockAfter, formatTick } from "@/lib/time"

const HEIGHT = 190
const M = { top: 18, right: 14, bottom: 26, left: 40 }

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

/**
 * Estimated BAC from the first drink until it reaches zero. The model counts
 * every drink as drunk at the start, so the line only ever falls.
 */
export function BacChart({
  ingestedMl,
  bodyWaterMl,
  elapsedHours,
  minutesToLimit,
  startMinutesOfDay,
}: {
  /** Unrounded alcohol drunk, in mL. */
  ingestedMl: number
  bodyWaterMl: number
  elapsedHours: number
  minutesToLimit: number
  startMinutesOfDay: number
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hoverHours, setHoverHours] = useState<number | null>(null)

  const model = useMemo(() => {
    const peak = calcBac(ingestedMl, bodyWaterMl)
    const zeroAt = ingestedMl / METABOLIC_REMOVAL_RATE_MLPH
    const nowBac = bacAtHours(ingestedMl, elapsedHours, bodyWaterMl)
    const limitFuture = minutesToLimit > 0 ? elapsedHours + minutesToLimit / 60 : null
    const limitPast =
      minutesToLimit === 0 && peak > DRIVING_LIMIT
        ? (ingestedMl - calcAlcoholRemainingFromBac(DRIVING_LIMIT, bodyWaterMl)) / METABOLIC_REMOVAL_RATE_MLPH
        : null
    const xMax = Math.max(1, Math.max(elapsedHours, zeroAt) * 1.06)
    const yTop = Math.max(peak, 0.07) * 1.15
    const yStep = [0.02, 0.05, 0.1, 0.2, 0.5, 1].find((s) => yTop / s <= 4) ?? 1
    const yMax = Math.ceil(yTop / yStep) * yStep
    return { peak, zeroAt, nowBac, limitFuture, limitPast, xMax, yMax, yStep }
  }, [ingestedMl, bodyWaterMl, elapsedHours, minutesToLimit])

  const innerW = Math.max(0, width - M.left - M.right)
  const innerH = HEIGHT - M.top - M.bottom
  const x = (h: number) => M.left + (h / model.xMax) * innerW
  const y = (bac: number) => M.top + innerH - (bac / model.yMax) * innerH

  const yTicks: number[] = []
  for (let v = 0; v <= model.yMax + 1e-9; v += model.yStep) yTicks.push(Math.round(v * 1000) / 1000)

  const hourStep = [1, 2, 3, 4, 6, 12, 24].find((s) => (innerW / model.xMax) * s >= 56) ?? 24
  // Ticks on the hour, in clock time.
  const firstTick = (60 - (startMinutesOfDay % 60)) % 60 / 60
  const xTicks: number[] = []
  for (let h = firstTick; h <= model.xMax; h += 1) {
    const clockHour = Math.round(startMinutesOfDay / 60 + h)
    if (clockHour % hourStep === 0) xTicks.push(h)
  }

  const zeroX = Math.min(model.zeroAt, model.xMax)
  const line = `M${x(0)},${y(model.peak)} L${x(zeroX)},${y(bacAtHours(ingestedMl, zeroX, bodyWaterMl))}${
    model.zeroAt < model.xMax ? ` L${x(model.xMax)},${y(0)}` : ""
  }`
  const area = `${line} L${x(model.xMax)},${y(0)} L${x(0)},${y(0)} Z`

  const timeAt = (h: number) => formatClockAfter(startMinutesOfDay, Math.round(h * 60))
  const hover = hoverHours === null ? null : { h: hoverHours, bac: bacAtHours(ingestedMl, hoverHours, bodyWaterMl) }

  const snap = (h: number) => Math.min(model.xMax, Math.max(0, Math.round((h * 60) / 5) * 5 / 60))

  const limitDot = model.limitFuture ?? model.limitPast
  const limitLabel =
    model.limitFuture !== null
      ? `Drive from ${timeAt(model.limitFuture)}`
      : model.limitPast !== null
        ? `Under 0.05 at ${timeAt(model.limitPast)}`
        : null

  const summary = [
    `Starts at ${model.peak.toFixed(3)}% at ${timeAt(0)}.`,
    `Now ${model.nowBac.toFixed(3)}%.`,
    limitLabel ? `${limitLabel}.` : "",
    `Back to zero at ${timeAt(model.zeroAt)}.`,
  ].join(" ")

  return (
    <figure className="grid min-w-0 gap-2">
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="font-display text-base font-semibold">Your night, plotted</span>
        <span className="text-xs text-muted-foreground">BAC %, from your first drink</span>
      </figcaption>
      <div
        ref={ref}
        className="relative min-w-0 overflow-hidden rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        tabIndex={0}
        role="group"
        aria-label={`BAC chart. ${summary} Use the left and right arrow keys to read values.`}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          setHoverHours(snap(((event.clientX - rect.left - M.left) / innerW) * model.xMax))
        }}
        onPointerLeave={() => setHoverHours(null)}
        onBlur={() => setHoverHours(null)}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Escape") return
          event.preventDefault()
          if (event.key === "Escape") return setHoverHours(null)
          const step = event.key === "ArrowLeft" ? -0.25 : 0.25
          setHoverHours((h) => snap((h ?? elapsedHours) + step))
        }}
      >
        {width > 0 ? (
          <svg width={width} height={HEIGHT} className="block max-w-full touch-pan-y select-none" aria-hidden="true">
            <defs>
              <linearGradient id="bac-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--beer)" stopOpacity="0.22" />
                <stop offset="1" stopColor="var(--beer)" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {yTicks.map((v) => (
              <g key={v}>
                <line x1={M.left} x2={width - M.right} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth="1" />
                <text x={M.left - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted-foreground)" className="tabular">
                  {v === 0 ? "0" : v.toFixed(2).replace(/^0/, "")}
                </text>
              </g>
            ))}
            {xTicks.map((h) => (
              <text
                key={h}
                x={x(h)}
                y={HEIGHT - 6}
                textAnchor={x(h) > width - M.right - 18 ? "end" : x(h) < M.left + 18 ? "start" : "middle"}
                fontSize="11"
                fill="var(--muted-foreground)"
              >
                {formatTick(startMinutesOfDay + h * 60)}
              </text>
            ))}

            {/* Over-the-limit band */}
            <rect
              x={M.left}
              y={M.top}
              width={innerW}
              height={Math.max(0, y(DRIVING_LIMIT) - M.top)}
              fill="var(--tier-taxi)"
              opacity="0.05"
            />
            <line
              x1={M.left}
              x2={width - M.right}
              y1={y(DRIVING_LIMIT)}
              y2={y(DRIVING_LIMIT)}
              stroke="var(--tier-wait)"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <text x={width - M.right} y={y(DRIVING_LIMIT) - 6} textAnchor="end" fontSize="11" fontWeight="600" fill="var(--foreground)">
              0.05 limit
            </text>

            <path d={area} fill="url(#bac-area)" />
            <path d={line} fill="none" stroke="var(--beer)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

            {limitDot !== null && limitLabel ? (
              <g>
                <circle cx={x(limitDot)} cy={y(DRIVING_LIMIT)} r="5" fill="var(--tier-sober)" stroke="var(--card)" strokeWidth="2" />
                <text
                  x={x(limitDot)}
                  y={y(DRIVING_LIMIT) + 20}
                  textAnchor={x(limitDot) > width - 90 ? "end" : x(limitDot) < M.left + 60 ? "start" : "middle"}
                  fontSize="11"
                  fontWeight="600"
                  fill="var(--foreground)"
                >
                  {limitLabel}
                </text>
              </g>
            ) : null}

            {/* Now */}
            <line x1={x(elapsedHours)} x2={x(elapsedHours)} y1={M.top} y2={y(0)} stroke="var(--foreground)" strokeOpacity="0.25" strokeWidth="1" />
            <circle cx={x(elapsedHours)} cy={y(model.nowBac)} r="5.5" fill="var(--foreground)" stroke="var(--card)" strokeWidth="2" />
            <text
              x={x(elapsedHours) + (x(elapsedHours) > width - 50 ? -8 : 8)}
              y={Math.max(M.top + 10, y(model.nowBac) - 8)}
              textAnchor={x(elapsedHours) > width - 50 ? "end" : "start"}
              fontSize="11"
              fontWeight="700"
              fill="var(--foreground)"
            >
              Now
            </text>

            {hover ? (
              <g>
                <line x1={x(hover.h)} x2={x(hover.h)} y1={M.top} y2={y(0)} stroke="var(--foreground)" strokeOpacity="0.5" strokeWidth="1" />
                <circle cx={x(hover.h)} cy={y(hover.bac)} r="4.5" fill="var(--beer)" stroke="var(--card)" strokeWidth="2" />
              </g>
            ) : null}
          </svg>
        ) : (
          <div style={{ height: HEIGHT }} />
        )}
        {hover ? (
          <div
            className="pointer-events-none absolute top-1 rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs shadow-lg"
            style={{ left: Math.min(Math.max(x(hover.h) - 56, 0), Math.max(0, width - 112)), width: 112 }}
            aria-live="polite"
          >
            <div className="font-display text-sm font-semibold tabular">{hover.bac.toFixed(3)}%</div>
            <div className="text-muted-foreground">{timeAt(hover.h)}</div>
          </div>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">
        Like the original calculator, this counts every drink from your first one, so the line only falls. Real BAC rises
        for 30 to 90 minutes after each drink.
      </p>
    </figure>
  )
}
