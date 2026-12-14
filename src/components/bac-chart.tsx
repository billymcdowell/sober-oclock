import { useEffect, useMemo, useRef, useState } from "react"

import { bacAtHours, calcAlcoholRemainingFromBac, calcBac, DRIVING_LIMIT, METABOLIC_REMOVAL_RATE_MLPH } from "@/lib/bac"
import { limitNumber, limitText, reading, withUnit, type Measure } from "@/lib/measure"
import { formatClockAfter, formatTick } from "@/lib/time"

/** The default height, for a phone. */
const HEIGHT = 230
const M = { top: 26, right: 8, bottom: 32, left: 44 }
/** Chart text is never under 16px. */
const FONT = 16
/** Rough width of chart text, for keeping labels inside the plot. */
const textWidth = (text: string) => text.length * FONT * 0.55
/** A ring of card colour behind a label, so it stays readable where it crosses the line. */
const HALO = { stroke: "var(--card)", strokeWidth: 4, strokeLinejoin: "round", paintOrder: "stroke" } as const

/**
 * Left edge of the label under the crossing dot: left of the dot where the curve is above the line,
 * else right of it, else as near the dot as the plot allows on a narrow phone.
 */
function limitLabelX(dotX: number, labelWidth: number, width: number) {
  const min = M.left
  const max = width - M.right - labelWidth
  if (dotX - 10 - labelWidth >= min) return dotX - 10 - labelWidth
  if (dotX + 10 <= max) return dotX + 10
  return Math.max(min, Math.min(max, dotX - labelWidth / 2))
}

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
  measure,
  height = HEIGHT,
}: {
  /** Unrounded alcohol drunk, in mL. */
  ingestedMl: number
  bodyWaterMl: number
  elapsedHours: number
  minutesToLimit: number
  startMinutesOfDay: number
  measure: Measure
  /** In px. */
  height?: number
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
    // Ticks fall on round numbers in the unit shown, so the scale is worked out in it.
    const per = reading(1, measure)
    const yTop = Math.max(peak, DRIVING_LIMIT + 0.02) * per * 1.15
    const steps = measure === "breath" ? [10, 20, 50, 100, 200, 500] : [0.02, 0.05, 0.1, 0.2, 0.5, 1]
    const yStep = steps.find((s) => yTop / s <= 4) ?? steps[steps.length - 1]
    const ticks = Math.ceil(yTop / yStep - 1e-9)
    return { peak, zeroAt, nowBac, limitFuture, limitPast, xMax, yMax: (ticks * yStep) / per, yStep, ticks, per }
  }, [ingestedMl, bodyWaterMl, elapsedHours, minutesToLimit, measure])

  const innerW = Math.max(0, width - M.left - M.right)
  const innerH = height - M.top - M.bottom
  const x = (h: number) => M.left + (h / model.xMax) * innerW
  const y = (bac: number) => M.top + innerH - (bac / model.yMax) * innerH

  // Each tick as [its BAC, its label].
  const yTicks = Array.from({ length: model.ticks + 1 }, (_, i) => {
    const shown = i * model.yStep
    const label = shown === 0 ? "0" : measure === "breath" ? String(shown) : shown.toFixed(2).replace(/^0/, "")
    return [shown / model.per, label] as const
  })
  const limit = limitNumber(measure)

  const hourStep = [1, 2, 3, 4, 6, 12, 24].find((s) => (innerW / model.xMax) * s >= 76) ?? 24
  // Ticks on the hour, in clock time.
  const firstTick = ((60 - (startMinutesOfDay % 60)) % 60) / 60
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

  const snap = (h: number) => Math.min(model.xMax, Math.max(0, (Math.round((h * 60) / 5) * 5) / 60))

  const limitDot = model.limitFuture ?? model.limitPast
  // The "Now" label sits above and right of its dot; move the limit label left if they'd touch.
  const limitLabelLeft =
    x(elapsedHours) + 10 + textWidth("Now") > width - M.right - textWidth(`${limit} limit`) &&
    Math.abs(y(model.nowBac) - y(DRIVING_LIMIT)) < FONT * 1.6
  const limitLabel =
    model.limitFuture !== null
      ? `Drive from ${timeAt(model.limitFuture)}`
      : model.limitPast !== null
        ? `Under ${limit} at ${timeAt(model.limitPast)}`
        : null

  const summary = [
    `Starts at ${withUnit(model.peak, measure)} at ${timeAt(0)}.`,
    `Now ${withUnit(model.nowBac, measure)}.`,
    limitLabel ? `${limitLabel}.` : "",
    `Back to zero at ${timeAt(model.zeroAt)}.`,
  ].join(" ")

  return (
    <figure className="grid min-w-0 gap-2">
      <figcaption className="grid">
        <span className="text-xl font-extrabold tracking-tight">Your night, plotted</span>
        <span className="text-muted-foreground">
          {measure === "breath" ? "Breath alcohol, µg per 100 mL" : "BAC %"}, from your first drink. <span className="pointer-fine:hidden">Tap or drag to read it.</span>
          <span className="hidden pointer-fine:inline">Point at it to read it.</span>
        </span>
      </figcaption>
      <div
        ref={ref}
        className="relative min-w-0 overflow-hidden rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        tabIndex={0}
        role="group"
        aria-label={`${measure === "breath" ? "Breath alcohol" : "BAC"} chart. ${summary} Use the left and right arrow keys to read values.`}
        onPointerDown={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          setHoverHours(snap(((event.clientX - rect.left - M.left) / innerW) * model.xMax))
        }}
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          setHoverHours(snap(((event.clientX - rect.left - M.left) / innerW) * model.xMax))
        }}
        onPointerLeave={(event) => {
          // A finger lifting also "leaves"; keep the readout until the chart loses focus.
          if (event.pointerType === "mouse") setHoverHours(null)
        }}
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
          <svg width={width} height={height} className="block max-w-full touch-pan-y select-none" aria-hidden="true">
            <defs>
              <linearGradient id="bac-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--beer)" stopOpacity="0.22" />
                <stop offset="1" stopColor="var(--beer)" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {yTicks.map(([v, label]) => (
              <g key={label}>
                <line x1={M.left} x2={width - M.right} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth="1" />
                <text
                  x={M.left - 8}
                  y={y(v) + 5}
                  textAnchor="end"
                  fontSize={FONT}
                  fill="var(--muted-foreground)"
                  className="tabular"
                >
                  {label}
                </text>
              </g>
            ))}
            {xTicks.map((h) => (
              <text
                key={h}
                x={x(h)}
                y={height - 6}
                textAnchor={x(h) > width - M.right - 24 ? "end" : x(h) < M.left + 24 ? "start" : "middle"}
                fontSize={FONT}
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
              stroke="var(--foam)"
              strokeOpacity="0.85"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <text
              x={limitLabelLeft ? M.left + 6 : width - M.right}
              y={y(DRIVING_LIMIT) - 8}
              textAnchor={limitLabelLeft ? "start" : "end"}
              fontSize={FONT}
              fontWeight="600"
              fill="var(--foreground)"
              {...HALO}
            >
              {limit} limit
            </text>

            <path d={area} fill="url(#bac-area)" />
            <path
              d={line}
              fill="none"
              stroke="var(--beer)"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {limitDot !== null && limitLabel ? (
              <g>
                <circle
                  cx={x(limitDot)}
                  cy={y(DRIVING_LIMIT)}
                  r="5"
                  fill="var(--tier-sober)"
                  stroke="var(--card)"
                  strokeWidth="2"
                />
                {/* A crossing already past is described under the chart, clear of the "Now" label. */}
                {model.limitFuture !== null ? (
                  <text
                    x={limitLabelX(x(limitDot), textWidth(limitLabel), width)}
                    y={y(DRIVING_LIMIT) + 24}
                    textAnchor="start"
                    fontSize={FONT}
                    fontWeight="600"
                    fill="var(--foreground)"
                    {...HALO}
                  >
                    {limitLabel}
                  </text>
                ) : null}
              </g>
            ) : null}

            {/* Now */}
            <line
              x1={x(elapsedHours)}
              x2={x(elapsedHours)}
              y1={M.top}
              y2={y(0)}
              stroke="var(--foreground)"
              strokeOpacity="0.25"
              strokeWidth="1"
            />
            <circle
              cx={x(elapsedHours)}
              cy={y(model.nowBac)}
              r="5.5"
              fill="var(--foreground)"
              stroke="var(--card)"
              strokeWidth="2"
            />
            <text
              x={x(elapsedHours) + (x(elapsedHours) > width - 56 ? -10 : 10)}
              y={Math.max(M.top - 6, y(model.nowBac) - 10)}
              textAnchor={x(elapsedHours) > width - 56 ? "end" : "start"}
              fontSize={FONT}
              fontWeight="700"
              fill="var(--foreground)"
              {...HALO}
            >
              Now
            </text>

            {hover ? (
              <g>
                <line
                  x1={x(hover.h)}
                  x2={x(hover.h)}
                  y1={M.top}
                  y2={y(0)}
                  stroke="var(--foreground)"
                  strokeOpacity="0.5"
                  strokeWidth="1"
                />
                <circle
                  cx={x(hover.h)}
                  cy={y(hover.bac)}
                  r="4.5"
                  fill="var(--beer)"
                  stroke="var(--card)"
                  strokeWidth="2"
                />
              </g>
            ) : null}
          </svg>
        ) : (
          <div style={{ height }} />
        )}
        {hover ? (
          <div
            className="pointer-events-none absolute top-0 rounded-lg border border-input bg-well px-3 py-2 text-base"
            style={{ left: Math.min(Math.max(x(hover.h) - 68, 0), Math.max(0, width - 136)), width: 136 }}
            aria-live="polite"
          >
            <div className="text-lg leading-tight font-extrabold tabular">{withUnit(hover.bac, measure)}</div>
            <div className="text-muted-foreground">{timeAt(hover.h)}</div>
          </div>
        ) : null}
      </div>
      {model.limitPast !== null ? (
        <p className="flex items-center gap-2.5">
          <span className="size-3 shrink-0 rounded-full bg-[var(--tier-sober)]" aria-hidden="true" />
          You dropped under {limitText(measure)} at {timeAt(model.limitPast)}.
        </p>
      ) : null}
      <p className="text-muted-foreground text-pretty">
        Counts every drink from your first, so the line only falls.
      </p>
    </figure>
  )
}
