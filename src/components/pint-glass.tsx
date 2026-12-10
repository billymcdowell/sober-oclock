import { cn } from "@/lib/utils"

/** BAC that fills the glass to the brim. */
const FULL_AT = 0.15
const LIMIT = 0.05

const TOP = 14 // brim
const BOTTOM = 166 // inside of the base
const SURFACE_MAX = 30 // highest the beer sits, leaving room for foam

const levelFor = (bac: number) => {
  const fraction = Math.min(Math.max(bac / FULL_AT, 0), 1)
  return BOTTOM - fraction * (BOTTOM - SURFACE_MAX)
}

const BUBBLES = [
  { x: 40, r: 2.2, delay: 0, dur: 3.2 },
  { x: 58, r: 1.6, delay: 1.1, dur: 2.6 },
  { x: 71, r: 2.4, delay: 0.5, dur: 3.6 },
  { x: 84, r: 1.4, delay: 1.9, dur: 2.9 },
  { x: 50, r: 1.2, delay: 2.4, dur: 2.4 },
  { x: 77, r: 1.8, delay: 2.9, dur: 3.1 },
]

/**
 * A pint whose beer level shows the BAC, with the 0.05% line etched on the
 * glass. Purely decorative: the numbers sit next to it as text.
 */
export function PintGlass({ bac, tipsy, className }: { bac: number; tipsy?: boolean; className?: string }) {
  const empty = bac <= 0
  // An empty glass hides the beer below the base.
  const level = empty ? BOTTOM + 20 : levelFor(bac)
  const limitY = levelFor(LIMIT)
  const overflowing = bac > FULL_AT

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative h-40 shrink-0",
        tipsy && "motion-safe:animate-[tipsy_2.8s_ease-in-out_infinite]",
        className,
      )}
      style={{ transformOrigin: "50% 100%" }}
    >
      <svg viewBox="0 0 120 180" className="h-full w-auto overflow-visible">
        <defs>
          <clipPath id="glass-inside">
            <path d="M14 14 L106 14 L94 166 Q93 170 89 170 L31 170 Q27 170 26 166 Z" />
          </clipPath>
          <clipPath id="under-surface" clipPathUnits="userSpaceOnUse">
            <rect x="0" y="6" width="120" height="200" />
          </clipPath>
          <linearGradient id="beer-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--beer)" />
            <stop offset="1" stopColor="var(--beer-deep)" />
          </linearGradient>
          <linearGradient id="glass-shine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="white" stopOpacity="0.22" />
            <stop offset="0.35" stopColor="white" stopOpacity="0.04" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Glow under the glass */}
        <ellipse cx="60" cy="174" rx="44" ry="5" fill="var(--beer)" opacity={empty ? 0.05 : 0.22} />

        <g clipPath="url(#glass-inside)">
          <rect x="0" y="0" width="120" height="180" fill="white" opacity="0.03" />
          <g
            style={{
              transform: `translateY(${level}px)`,
              transition: "transform 900ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <rect x="0" y="0" width="120" height="200" fill="url(#beer-fill)" />
            <g clipPath="url(#under-surface)">
              {BUBBLES.map((b, i) => (
                <circle
                  key={i}
                  cx={b.x}
                  cy={BOTTOM - level - 4}
                  r={b.r}
                  fill="white"
                  opacity={0}
                  className="motion-safe:animate-[bubble-rise_var(--dur)_ease-in_infinite]"
                  style={
                    {
                      "--dur": `${b.dur}s`,
                      animationDelay: `${b.delay}s`,
                      transformBox: "fill-box",
                      transformOrigin: "center",
                    } as React.CSSProperties
                  }
                />
              ))}
            </g>
            {/* Foam */}
            <g className="motion-safe:animate-[foam-wobble_3s_ease-in-out_infinite]" opacity={empty ? 0 : 1}>
              <rect x="0" y="-9" width="120" height="12" fill="var(--foam)" />
              {[6, 20, 34, 48, 62, 76, 90, 104, 118].map((x, i) => (
                <circle key={x} cx={x} cy={-9} r={i % 2 ? 7 : 8.5} fill="var(--foam)" />
              ))}
            </g>
          </g>
        </g>

        {/* Foam spilling over the rim */}
        {overflowing ? (
          <g fill="var(--foam)" className="motion-safe:animate-[foam-wobble_2s_ease-in-out_infinite]">
            <ellipse cx="60" cy="10" rx="50" ry="9" />
            <circle cx="22" cy="7" r="9" />
            <circle cx="44" cy="2" r="10" />
            <circle cx="70" cy="1" r="11" />
            <circle cx="95" cy="6" r="9" />
            <path d="M104 12 q6 8 2 22 q-2 4 -4 0 q-1 -10 -6 -18 Z" />
            <path d="M18 14 q-5 7 -2 15 q2 3 4 0 q0 -8 4 -13 Z" />
          </g>
        ) : null}

        {/* Glass */}
        <path
          d="M14 14 L106 14 L94 166 Q93 170 89 170 L31 170 Q27 170 26 166 Z"
          fill="url(#glass-shine)"
          stroke="white"
          strokeOpacity="0.45"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d="M22 24 L31 150" stroke="white" strokeOpacity="0.25" strokeWidth="3" strokeLinecap="round" />

        {/* The 0.05% line */}
        <line
          x1={14 + ((limitY - TOP) / (BOTTOM - TOP)) * 12}
          x2={106 - ((limitY - TOP) / (BOTTOM - TOP)) * 12}
          y1={limitY}
          y2={limitY}
          stroke="white"
          strokeOpacity="0.85"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
      </svg>
      {/* The etching's label, as real 16px text beside the glass. */}
      <span
        className="absolute left-full ml-1.5 -translate-y-1/2 text-base leading-none font-semibold text-muted-foreground tabular"
        style={{ top: `${(limitY / 180) * 100}%` }}
      >
        0.05
      </span>
    </div>
  )
}
