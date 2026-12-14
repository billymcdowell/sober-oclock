import { DRIVING_LIMIT } from "@/lib/bac"
import { cn } from "@/lib/utils"

/** BAC that fills the face to the brim. */
const FULL_AT = 0.15

const C = 100 // centre of the 200 × 200 view
const FACE = 82 // radius of the face the beer fills
const RING = 92 // radius of the ring the wait is drawn on
const BOTTOM = C + FACE
const SURFACE_MAX = C - FACE + 14 // highest the beer sits, leaving room for foam
/** The beer, the arc and its dot all move on this, so they arrive together. */
const FILL_TRANSITION = "900ms cubic-bezier(0.22, 1, 0.36, 1)"

const levelFor = (bac: number) => {
  const fraction = Math.min(Math.max(bac / FULL_AT, 0), 1)
  return BOTTOM - fraction * (BOTTOM - SURFACE_MAX)
}

/** A point on a circle, from an angle in degrees clockwise from 12 o'clock. */
const polar = (radius: number, degrees: number) => {
  const radians = ((degrees - 90) * Math.PI) / 180
  return { x: C + radius * Math.cos(radians), y: C + radius * Math.sin(radians) }
}

/** Degrees round a 12-hour face for a time of day. */
const hourAngle = (minutesOfDay: number) => ((((minutesOfDay % 720) + 720) % 720) / 720) * 360

/**
 * The logo, working: a clock face filled with beer to the BAC, the 0.05% line
 * marked across it, its hands at the time now, and an arc on the rim from now
 * to the time you're back under the limit. Purely a picture: every number it
 * shows is written out as text beside it.
 */
export function SoberClock({
  bac,
  nowMinutesOfDay,
  minutesToLimit,
  limitLabel,
  tipsy,
  className,
}: {
  bac: number
  nowMinutesOfDay: number
  /** Minutes until under the limit, or 0 when already under. */
  minutesToLimit: number
  /** The limit as it's marked on the line, such as 0.05 or 22. */
  limitLabel: string
  tipsy?: boolean
  className?: string
}) {
  const empty = bac <= 0
  // An empty face hides the beer below the rim.
  const level = empty ? BOTTOM + 20 : levelFor(bac)
  const limitY = levelFor(DRIVING_LIMIT)
  const limitHalf = Math.sqrt(FACE ** 2 - (limitY - C) ** 2)
  const covered = bac >= DRIVING_LIMIT
  const overflowing = bac > FULL_AT

  const nowAngle = hourAngle(nowMinutesOfDay)
  const minuteAngle = (((nowMinutesOfDay % 60) + 60) % 60) * 6
  // The ring is 720 minutes round, so the arc's length is the wait itself.
  const wait = Math.min(Math.max(minutesToLimit, 0), 720)

  const hand = (length: number, degrees: number) => {
    const tip = polar(length, degrees)
    return `M${C},${C} L${tip.x},${tip.y}`
  }

  return (
    <div
      aria-hidden="true"
      className={cn("relative shrink-0", tipsy && "motion-safe:animate-[tipsy_2.8s_ease-in-out_infinite]", className)}
      style={{ transformOrigin: "50% 100%" }}
    >
      <svg viewBox="0 0 200 200" className="size-full overflow-visible">
        <defs>
          <clipPath id="clock-face">
            <circle cx={C} cy={C} r={FACE} />
          </clipPath>
          <linearGradient id="clock-beer" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--beer)" />
            <stop offset="1" stopColor="var(--beer-deep)" />
          </linearGradient>
        </defs>

        {/* The ring, and the wait drawn round it from now */}
        <circle cx={C} cy={C} r={RING} fill="none" stroke="var(--well)" strokeWidth="12" />
        <circle
          cx={C}
          cy={C}
          r={RING}
          fill="none"
          stroke="var(--ale)"
          strokeWidth="12"
          pathLength={720}
          strokeDasharray={`${wait} 720`}
          transform={`rotate(${nowAngle - 90} ${C} ${C})`}
          style={{ transition: `stroke-dasharray ${FILL_TRANSITION}` }}
        />
        {/* Hour marks, cut through the ring */}
        {Array.from({ length: 12 }, (_, i) => {
          const inner = polar(RING - 6, i * 30)
          const outer = polar(RING + 6, i * 30)
          return (
            <line
              key={i}
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="var(--card)"
              strokeWidth={i % 3 === 0 ? 3.5 : 2}
            />
          )
        })}

        {/* The face, and the beer in it */}
        <circle cx={C} cy={C} r={FACE} fill="var(--well)" />
        <g clipPath="url(#clock-face)">
          <g
            style={{
              transform: `translateY(${level}px)`,
              transition: `transform ${FILL_TRANSITION}`,
            }}
          >
            <rect x="0" y="0" width="200" height="200" fill="url(#clock-beer)" />
            <g opacity={empty ? 0 : 1} fill="var(--foam)">
              <rect x="0" y="-8" width="200" height="11" />
              {Array.from({ length: 12 }, (_, i) => (
                <circle key={i} cx={i * 17 + 4} cy={-8} r={i % 2 ? 6.5 : 8} />
              ))}
            </g>
          </g>
        </g>

        {/* The limit line */}
        <line
          x1={C - limitHalf}
          x2={C + limitHalf}
          y1={limitY}
          y2={limitY}
          stroke={covered ? "var(--primary-foreground)" : "var(--foam)"}
          strokeOpacity="0.85"
          strokeWidth="2"
          strokeDasharray="5 4"
        />

        {/* Head spilling over the rim */}
        {overflowing ? (
          <g fill="var(--foam)">
            <circle cx="64" cy="26" r="11" />
            <circle cx="84" cy="16" r="13" />
            <circle cx="106" cy="14" r="13" />
            <circle cx="127" cy="20" r="12" />
            <circle cx="142" cy="32" r="9" />
            <path d="M58 30 q-7 10 -3 22 q3 4 5 0 q0 -11 6 -18 Z" />
          </g>
        ) : null}

        {/* Hands at the time now */}
        <g strokeLinecap="round" fill="none">
          <path d={hand(44, nowAngle)} stroke="var(--well)" strokeWidth="11" />
          <path d={hand(64, minuteAngle)} stroke="var(--well)" strokeWidth="9" />
          <path d={hand(44, nowAngle)} stroke="var(--foam)" strokeWidth="7" />
          <path d={hand(64, minuteAngle)} stroke="var(--foam)" strokeWidth="5" />
        </g>
        <circle cx={C} cy={C} r="7" fill="var(--foam)" stroke="var(--well)" strokeWidth="2" />

        {/* Where the wait ends. Turned like the arc, now and then the wait, with the
            arc's timing, so the dot rides the end of the arc as it grows. Always
            drawn, so the first drink sends it out from now rather than popping in. */}
        <g transform={`rotate(${nowAngle} ${C} ${C})`}>
          <g
            style={{
              transform: `rotate(${(wait / 720) * 360}deg)`,
              transformOrigin: `${C}px ${C}px`,
              opacity: wait > 0 && wait < 720 ? 1 : 0,
              transition: `transform ${FILL_TRANSITION}, opacity 200ms ease`,
            }}
          >
            <circle cx={C} cy={C - RING} r="7.5" fill="var(--foam)" stroke="var(--card)" strokeWidth="3" />
          </g>
        </g>
      </svg>
      {/* The line's label, as real 16px text */}
      <span
        className={cn(
          "absolute -translate-y-full pb-0.5 text-base leading-none font-bold tabular",
          covered ? "text-primary-foreground" : "text-foam",
        )}
        style={{ top: `${(limitY / 200) * 100}%`, right: `${((C - limitHalf + 10) / 200) * 100}%` }}
      >
        {limitLabel}
      </span>
    </div>
  )
}
