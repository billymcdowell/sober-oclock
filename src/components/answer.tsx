import { Siren } from "lucide-react"

import { BacChart } from "@/components/bac-chart"
import { ListGroup, ListRow } from "@/components/list"
import { SoberClock } from "@/components/sober-clock"
import { readAnswer, sentence, type AnswerProps } from "@/lib/answer"
import { formatDuration, METABOLIC_REMOVAL_RATE_MLPH, type BacResult } from "@/lib/bac"
import { formatNumber } from "@/lib/drinks"
import { formatClockAfter } from "@/lib/time"
import { cn } from "@/lib/utils"

/** The dial, the reading and when you can drive: the first thing on the Now screen. */
export function Answer(props: AnswerProps & { children?: React.ReactNode }) {
  const { result, nowMinutesOfDay, children } = props
  const { bac, tier } = result
  const { showNumbers, copy, severe, wait, waitLine, headline, detail } = readAnswer(props)

  return (
    <section aria-labelledby="answer" className="grid grid-cols-[minmax(0,1fr)] gap-7">
      {/* One status message for screen readers. The rest isn't live:
          its countdown and BAC change every minute on the live clock. */}
      <p role="status" className="sr-only">
        {showNumbers ? `${headline} ${severe ? waitLine : sentence(copy.title)}` : ""}
      </p>

      {severe ? (
        <p
          className={cn(
            "relative flex items-start gap-3 rounded-2xl bg-destructive/15 px-4 py-3.5 text-lg font-semibold text-pretty",
            tier === "deadly" &&
              "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[0_0_0_6px_oklch(0.66_0.23_25/25%)] motion-safe:after:animate-[alarm_1.6s_ease-in-out_infinite]",
          )}
        >
          <Siren className="mt-0.5 size-6 shrink-0 text-destructive" aria-hidden="true" />
          Signs of alcohol poisoning include confusion, vomiting, slow breathing and not waking up. Don't leave them
          alone.
        </p>
      ) : null}

      <div className="grid justify-items-center gap-5">
        <SoberClock
          bac={showNumbers ? bac! : 0}
          nowMinutesOfDay={nowMinutesOfDay}
          minutesToLimit={wait}
          tipsy={showNumbers && (tier === "sloppy" || tier === "blurry" || severe)}
          className="size-[min(62vw,16rem)]"
        />
        <div className="grid justify-items-center gap-1.5">
          <span className="text-muted-foreground">Blood alcohol</span>
          <span className="text-[clamp(2.75rem,14vw,4rem)] leading-none font-extrabold tracking-tight whitespace-nowrap tabular">
            {showNumbers ? bac!.toFixed(3) : <span className="text-muted-foreground">0.000</span>}
            <span className="ml-0.5 text-[0.5em] font-bold text-muted-foreground">%</span>
          </span>
          {showNumbers ? (
            <span className="mt-1.5 flex items-center gap-2 rounded-full bg-card py-1.5 pr-3.5 pl-3 font-semibold">
              <span className="size-3 shrink-0 rounded-full" style={{ background: copy.color }} aria-hidden="true" />
              {copy.label}
            </span>
          ) : null}
        </div>
      </div>

      <div className="grid gap-2 text-center">
        <h2
          id="answer"
          className="text-[clamp(2rem,9vw,2.75rem)] leading-[1.05] font-extrabold tracking-[-0.02em] text-balance"
        >
          {headline}
        </h2>
        <p className="text-lg text-balance text-muted-foreground">{detail}</p>
      </div>

      {severe ? (
        <p className="rounded-2xl bg-card px-5 py-4 text-lg text-pretty">{waitLine}</p>
      ) : showNumbers ? (
        <p className="rounded-2xl bg-card px-5 py-4 text-lg text-pretty">
          <strong
            className={cn(
              "inline-block font-extrabold",
              tier === "sloppy" && "-rotate-2",
              tier === "blurry" && "[text-shadow:4px_1px_0_color-mix(in_oklch,var(--foreground)_35%,transparent)]",
            )}
          >
            {sentence(copy.title)}
          </strong>{" "}
          {copy.line}
        </p>
      ) : null}

      {children}
    </section>
  )
}

/** The numbers behind the answer, and the night on a chart. */
export function NightStats({
  result,
  nowMinutesOfDay,
  rawIngestedMl,
  bodyWaterMl,
  elapsedHours,
  startMinutesOfDay,
  wide = false,
}: {
  result: BacResult
  nowMinutesOfDay: number
  /** Unrounded alcohol drunk, in mL, for the chart. */
  rawIngestedMl: number
  bodyWaterMl: number
  elapsedHours: number
  startMinutesOfDay: number
  /** The desktop layout: the numbers as a row of tiles over a taller chart. */
  wide?: boolean
}) {
  const { remainingMl, minutesToLimit } = result
  const minutesToZero = remainingMl ? Math.ceil((remainingMl * 60) / METABOLIC_REMOVAL_RATE_MLPH) : 0
  const stats = [
    {
      title: "Alcohol drunk",
      detail: `${formatNumber(result.standardDrinks)} standard drinks`,
      value: `${formatNumber(result.ingestedMl)} mL`,
    },
    { title: "Still in you", detail: "Burns off at 10 mL an hour", value: `${formatNumber(remainingMl!)} mL` },
    {
      title: "Under 0.05%",
      detail: minutesToLimit! > 0 ? `Around ${formatClockAfter(nowMinutesOfDay, minutesToLimit!)}` : "Already",
      value: minutesToLimit! > 0 ? formatDuration(minutesToLimit!) : "Now",
    },
    {
      title: "Back to zero",
      detail: minutesToZero > 0 ? `Around ${formatClockAfter(nowMinutesOfDay, minutesToZero)}` : "For zero-limit drivers",
      value: minutesToZero > 0 ? formatDuration(minutesToZero) : "Now",
    },
  ]
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
      {wide ? (
        <section aria-label="In numbers" className="@container">
          {/* Two by two in a narrow window, one row of four once each tile has room. */}
          <dl className="grid grid-cols-2 gap-3 @3xl:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.title} className="flex min-w-0 flex-col gap-1 rounded-2xl bg-card px-5 py-4">
                <dt className="font-semibold text-muted-foreground">{stat.title}</dt>
                <dd className="text-[1.75rem] leading-tight font-extrabold tracking-tight tabular">{stat.value}</dd>
                <dd className="text-muted-foreground text-pretty tabular">{stat.detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : (
        <ListGroup title="In numbers">
          {stats.map((stat) => (
            <ListRow key={stat.title} {...stat} />
          ))}
        </ListGroup>
      )}
      <div className={cn("rounded-[1.75rem] bg-card px-4 py-5 min-[360px]:px-5", wide && "px-6! py-6")}>
        <BacChart
          ingestedMl={rawIngestedMl}
          bodyWaterMl={bodyWaterMl}
          elapsedHours={elapsedHours}
          minutesToLimit={minutesToLimit!}
          startMinutesOfDay={startMinutesOfDay}
          height={wide ? 300 : undefined}
        />
      </div>
    </div>
  )
}
