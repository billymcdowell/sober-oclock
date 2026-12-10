import { CarFront, Hourglass, Siren } from "lucide-react"

import { BacChart } from "@/components/bac-chart"
import { PintGlass } from "@/components/pint-glass"
import { Card, CardContent } from "@/components/ui/card"
import { DRIVING_LIMIT, formatDuration, METABOLIC_REMOVAL_RATE_MLPH, type BacResult } from "@/lib/bac"
import { formatNumber } from "@/lib/drinks"
import { formatClockAfter } from "@/lib/time"
import { EMPTY_COPY, INCOMPLETE_COPY, TIERS } from "@/lib/tiers"
import { cn } from "@/lib/utils"

export interface ResultsProps {
  result: BacResult
  hasDrinks: boolean
  /** Unrounded alcohol drunk, in mL, for the chart. */
  rawIngestedMl: number
  bodyWaterMl: number | null
  elapsedHours: number
  /** Minutes after midnight that "now" is, for the clock times. */
  nowMinutesOfDay: number
  startMinutesOfDay: number
}

export function ResultsPanel({
  result,
  hasDrinks,
  rawIngestedMl,
  bodyWaterMl,
  elapsedHours,
  nowMinutesOfDay,
  startMinutesOfDay,
}: ResultsProps) {
  const { bac, tier, minutesToLimit, remainingMl } = result
  const copy = !hasDrinks ? EMPTY_COPY : bac === null ? INCOMPLETE_COPY : TIERS[tier!]
  const showNumbers = hasDrinks && bac !== null
  const minutesToZero = remainingMl ? Math.ceil((remainingMl * 60) / METABOLIC_REMOVAL_RATE_MLPH) : 0
  const severe = tier === "stupor" || tier === "deadly"

  return (
    <Card
      className={cn(
        "relative overflow-hidden ring-1 transition-shadow",
        tier === "deadly" && hasDrinks && "motion-safe:animate-[alarm_1.6s_ease-in-out_infinite]",
      )}
      style={{ "--tier": copy.color } as React.CSSProperties}
    >
      {/* Tier glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 size-72 -translate-x-1/2 rounded-full opacity-25 blur-3xl transition-colors duration-700"
        style={{ background: "var(--tier)" }}
      />
      <CardContent className="relative grid grid-cols-[minmax(0,1fr)] gap-6 py-2">
        <div aria-live="polite" aria-atomic="true" className="grid gap-2">
          <span
            className="inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide uppercase transition-colors duration-500"
            style={{ borderColor: "color-mix(in oklch, var(--tier) 55%, transparent)", background: "color-mix(in oklch, var(--tier) 14%, transparent)" }}
          >
            <span className="size-2 rounded-full" style={{ background: "var(--tier)" }} aria-hidden="true" />
            {copy.label}
          </span>
          <h2
            className={cn(
              "font-display text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl",
              tier === "sloppy" && hasDrinks && "-rotate-1",
              tier === "blurry" && hasDrinks && "[text-shadow:4px_1px_0_color-mix(in_oklch,var(--foreground)_28%,transparent)]",
            )}
          >
            {copy.title}
          </h2>
          <p className="text-pretty text-muted-foreground">{copy.line}</p>
          {severe && hasDrinks ? (
            <p className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
              <Siren className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
              Signs of alcohol poisoning include confusion, vomiting, slow breathing and not waking up. Don't leave them alone.
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-[auto_1fr] items-center gap-5">
          <PintGlass
            bac={showNumbers ? bac! : 0}
            tipsy={showNumbers && (tier === "sloppy" || tier === "blurry" || severe)}
            className="h-36 sm:mr-4 sm:h-44"
          />
          <div className="grid gap-4">
            <div>
              <div className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Blood alcohol</div>
              <div className="font-display text-5xl font-bold tracking-tight tabular sm:text-6xl">
                {showNumbers ? bac!.toFixed(3) : <span className="text-muted-foreground/50">0.000</span>}
                <span className="ml-1 text-2xl text-muted-foreground">%</span>
              </div>
            </div>
            <DriveVerdict
              hasDrinks={hasDrinks}
              showNumbers={showNumbers}
              bac={bac}
              minutesToLimit={minutesToLimit}
              nowMinutesOfDay={nowMinutesOfDay}
            />
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-2">
          <Stat
            label="Alcohol drunk"
            value={`${formatNumber(result.ingestedMl)} mL`}
            sub={`${formatNumber(result.standardDrinks)} standard drinks`}
          />
          <Stat
            label="Still in you"
            value={showNumbers ? `${formatNumber(remainingMl!)} mL` : "–"}
            sub="Burns off at 10 mL an hour"
          />
          <Stat
            label="Back to 0.00"
            value={showNumbers ? (minutesToZero > 0 ? formatDuration(minutesToZero) : "Now") : "–"}
            sub={showNumbers && minutesToZero > 0 ? `Around ${formatClockAfter(nowMinutesOfDay, minutesToZero)}` : "For zero-limit drivers"}
          />
        </dl>

        {showNumbers && bodyWaterMl !== null ? (
          <BacChart
            ingestedMl={rawIngestedMl}
            bodyWaterMl={bodyWaterMl}
            elapsedHours={elapsedHours}
            minutesToLimit={minutesToLimit!}
            startMinutesOfDay={startMinutesOfDay}
          />
        ) : null}
      </CardContent>
    </Card>
  )
}

function DriveVerdict({
  hasDrinks,
  showNumbers,
  bac,
  minutesToLimit,
  nowMinutesOfDay,
}: {
  hasDrinks: boolean
  showNumbers: boolean
  bac: number | null
  minutesToLimit: number | null
  nowMinutesOfDay: number
}) {
  if (!showNumbers) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Hourglass className="size-4" aria-hidden="true" />
        {hasDrinks ? "Fill in your details to start the clock." : "The countdown starts with your first drink."}
      </div>
    )
  }
  if (minutesToLimit! > 0) {
    return (
      <div className="rounded-xl border border-border bg-background/50 p-3">
        <div className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          <CarFront className="size-4" aria-hidden="true" /> Under 0.05% in
        </div>
        <div className="font-display text-2xl font-bold tracking-tight text-primary tabular neon sm:text-3xl">
          {formatDuration(minutesToLimit!)}
        </div>
        <div className="text-sm text-muted-foreground">
          Around <span className="font-semibold text-foreground tabular">{formatClockAfter(nowMinutesOfDay, minutesToLimit!)}</span>
        </div>
      </div>
    )
  }
  return (
    <div className="rounded-xl border border-[color-mix(in_oklch,var(--tier-sober)_40%,transparent)] bg-[color-mix(in_oklch,var(--tier-sober)_8%,transparent)] p-3">
      <div className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-[var(--tier-sober)] uppercase">
        <CarFront className="size-4" aria-hidden="true" /> {bac! > 0 ? `Under ${DRIVING_LIMIT}%` : "All clear"}
      </div>
      <p className="mt-1 text-sm text-pretty">
        {bac! > 0
          ? "By this estimate you're under the limit. If you feel it at all, you're not fine to drive."
          : "No alcohol left by this estimate. Still feeling it? Then wait."}
      </p>
    </div>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-muted/50 px-2.5 py-2.5 sm:px-3">
      <dt className="text-[0.7rem] font-medium tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="font-display text-base font-semibold tabular sm:text-lg">{value}</dd>
      <dd className="text-xs leading-snug text-muted-foreground">{sub}</dd>
    </div>
  )
}
