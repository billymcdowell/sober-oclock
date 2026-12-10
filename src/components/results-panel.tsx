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
        "relative overflow-hidden",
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
      <CardContent className="relative grid grid-cols-[minmax(0,1fr)] gap-5 py-1">
        <div aria-live="polite" aria-atomic="true" className="grid gap-2">
          <span
            className="inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-base leading-tight font-semibold transition-colors duration-500"
            style={{
              borderColor: "color-mix(in oklch, var(--tier) 55%, transparent)",
              background: "color-mix(in oklch, var(--tier) 14%, transparent)",
            }}
          >
            <span className="size-2.5 rounded-full" style={{ background: "var(--tier)" }} aria-hidden="true" />
            {copy.label}
          </span>
          <h2
            className={cn(
              "font-display text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl",
              tier === "sloppy" && hasDrinks && "-rotate-1",
              tier === "blurry" &&
                hasDrinks &&
                "[text-shadow:4px_1px_0_color-mix(in_oklch,var(--foreground)_28%,transparent)]",
            )}
          >
            {copy.title}
          </h2>
          <p className="text-lg text-pretty text-muted-foreground">{copy.line}</p>
          {severe && hasDrinks ? (
            <p className="mt-1 flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-3">
              <Siren className="icon-regular mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
              Signs of alcohol poisoning include confusion, vomiting, slow breathing and not waking up. Don't leave them
              alone.
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-4">
          <PintGlass
            bac={showNumbers ? bac! : 0}
            tipsy={showNumbers && (tier === "sloppy" || tier === "blurry" || severe)}
            className="mr-11 h-28 min-[360px]:h-32 sm:h-40"
          />
          <div className="min-w-0">
            <div className="text-muted-foreground">Blood alcohol</div>
            <div className="font-display text-[clamp(2.5rem,12.5vw,3.75rem)] leading-none font-bold tracking-tight tabular">
              {showNumbers ? bac!.toFixed(3) : <span className="text-muted-foreground/50">0.000</span>}
              <span className="ml-1 text-2xl text-muted-foreground">%</span>
            </div>
          </div>
        </div>

        <DriveVerdict
          hasDrinks={hasDrinks}
          showNumbers={showNumbers}
          bac={bac}
          minutesToLimit={minutesToLimit}
          nowMinutesOfDay={nowMinutesOfDay}
        />

        <ul className="grid overflow-hidden rounded-xl bg-muted/50 sm:grid-cols-3">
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
            sub={
              showNumbers && minutesToZero > 0
                ? `Around ${formatClockAfter(nowMinutesOfDay, minutesToZero)}`
                : "For zero-limit drivers"
            }
          />
        </ul>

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
      <div className="flex items-center gap-2.5 rounded-xl bg-muted/50 px-4 py-3.5 text-muted-foreground">
        <Hourglass className="icon-regular size-5 shrink-0" aria-hidden="true" />
        {hasDrinks ? "Fill in your details to start the clock." : "The countdown starts with your first drink."}
      </div>
    )
  }
  if (minutesToLimit! > 0) {
    return (
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 rounded-xl border border-border bg-background/50 px-4 py-3.5">
        <div>
          <div className="flex items-center gap-2 font-medium text-muted-foreground">
            <CarFront className="size-5" aria-hidden="true" /> Under 0.05% in
          </div>
          <div className="font-display text-[clamp(1.75rem,9vw,2.25rem)] leading-tight font-bold tracking-tight text-primary tabular neon">
            {formatDuration(minutesToLimit!)}
          </div>
        </div>
        <div className="text-lg text-muted-foreground">
          Around{" "}
          <span className="font-semibold text-foreground tabular">
            {formatClockAfter(nowMinutesOfDay, minutesToLimit!)}
          </span>
        </div>
      </div>
    )
  }
  return (
    <div className="rounded-xl border border-[color-mix(in_oklch,var(--tier-sober)_40%,transparent)] bg-[color-mix(in_oklch,var(--tier-sober)_8%,transparent)] px-4 py-3.5">
      <div className="flex items-center gap-2 font-semibold text-[var(--tier-sober)]">
        <CarFront className="size-5" aria-hidden="true" /> {bac! > 0 ? `Under ${DRIVING_LIMIT}%` : "All clear"}
      </div>
      <p className="mt-1 text-pretty">
        {bac! > 0
          ? "By this estimate you're under the limit. If you feel it at all, you're not fine to drive."
          : "No alcohol left by this estimate. Still feeling it? Then wait."}
      </p>
    </div>
  )
}

/** A row on phones, a column from 640px up. */
function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <li className="flex items-start justify-between gap-4 border-border px-4 py-3 not-first:border-t sm:flex-col-reverse sm:justify-end sm:gap-0.5 sm:not-first:border-t-0 sm:not-first:border-l">
      <div className="min-w-0">
        <div className="font-medium">{label}</div>
        <div className="text-muted-foreground text-pretty">{sub}</div>
      </div>
      <div className="shrink-0 font-display text-xl font-semibold tabular sm:text-2xl">{value}</div>
    </li>
  )
}
