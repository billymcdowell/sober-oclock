import { useCallback } from "react"
import { RotateCcw } from "lucide-react"
import { toast } from "sonner"

import { DrinksCard, type NewDrink } from "@/components/drinks-card"
import { HowItWorks } from "@/components/how-it-works"
import { LogoMark } from "@/components/logo"
import { MobileSummary } from "@/components/mobile-summary"
import { ProfileCard } from "@/components/profile-card"
import { ResultsPanel } from "@/components/results-panel"
import { TimeCard } from "@/components/time-card"
import { Button } from "@/components/ui/button"
import { useNow } from "@/hooks/use-now"
import { usePersistentState } from "@/hooks/use-persistent-state"
import { alcoholMlInDrinks, bodyWaterFor, calculate, elapsedBetween, elapsedTimeHours } from "@/lib/bac"
import type { LoggedDrink } from "@/lib/drinks"
import {
  DEFAULT_PROFILE,
  newSession,
  profileHeightCm,
  profileWeightKg,
  type Profile,
  type Session,
} from "@/lib/state"
import { formatClockAfter, minutesOfDay, parseClock, toClock } from "@/lib/time"

const CHEERS = ["Cheers!", "Down the hatch.", "Noted. No judgement.", "Bottoms up.", "Logged. Pace yourself.", "Your liver has been informed."]

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

/** Negative durations make no sense; treat them as zero. */
const nonNegative = (value: string) => (parseInt(value) < 0 ? "0" : value)

export default function App() {
  const [profile, setProfile] = usePersistentState<Profile>("sober-oclock:profile", DEFAULT_PROFILE)
  const [session, setSession] = usePersistentState<Session & { startTouched?: boolean }>("sober-oclock:session", () =>
    newSession(),
  )
  const now = useNow()

  const patchSession = useCallback(
    (patch: Partial<Session> & { startTouched?: boolean }) => setSession((s) => ({ ...s, ...patch })),
    [setSession],
  )

  // Time
  const realNow = minutesOfDay(now)
  const nowMinutes = session.live ? realNow : (parseClock(session.nowTime) ?? realNow)
  const startMinutes = parseClock(session.startTime) ?? nowMinutes
  let elapsedHoursField: string | number
  let elapsedMinutesField: string | number
  let referenceNow: number
  if (session.timeMode === "clock") {
    const elapsed = elapsedBetween(startMinutes, nowMinutes)
    elapsedHoursField = Math.floor(elapsed / 60)
    elapsedMinutesField = elapsed % 60
    referenceNow = nowMinutes
  } else {
    elapsedHoursField = nonNegative(session.durationHours)
    elapsedMinutesField = nonNegative(session.durationMinutes)
    referenceNow = realNow
  }
  const elapsedHours = elapsedTimeHours(elapsedHoursField, elapsedMinutesField)
  const elapsedMinutes = Number.isFinite(elapsedHours) ? Math.round(elapsedHours * 60) : 0
  const startOfNight = session.timeMode === "clock" ? startMinutes : referenceNow - elapsedMinutes

  // Maths
  const drinker = {
    age: profile.age,
    sex: profile.sex,
    height: profileHeightCm(profile),
    weight: profileWeightKg(profile),
  }
  const result = calculate({
    ...drinker,
    elapsedHours: elapsedHoursField,
    elapsedMinutes: elapsedMinutesField,
    drinks: session.drinks,
  })
  const rawIngestedMl = alcoholMlInDrinks(session.drinks)
  const bodyWaterMl = bodyWaterFor(drinker)
  const hasDrinks = rawIngestedMl !== 0

  // Drinks
  const setDrinks = (drinks: LoggedDrink[]) => patchSession({ drinks })

  const addDrink = (drink: NewDrink) => {
    const logged: LoggedDrink = { ...drink, id: newId(), addedAt: Date.now() }
    const firstOfNight = session.drinks.length === 0
    // Start the clock on the first drink, unless a start time was already set by hand.
    const startClock = firstOfNight && session.timeMode === "clock" && !session.startTouched
    patchSession({
      drinks: [...session.drinks, logged],
      ...(startClock ? { startTime: toClock(nowMinutes) } : {}),
    })
    toast.success(`${drink.qty} × ${drink.typeId === "custom" ? drink.name : drink.vessel} added`, {
      description: startClock
        ? `Clock started at ${formatClockAfter(nowMinutes, 0)}. ${CHEERS[0]}`
        : CHEERS[Math.floor(Math.random() * CHEERS.length)],
    })
  }

  const withUndo = (message: string, previous: Session) =>
    toast(message, { action: { label: "Undo", onClick: () => setSession(previous) } })

  const removeDrink = (id: string) => {
    const previous = session
    setDrinks(session.drinks.filter((d) => d.id !== id))
    withUndo("Drink removed", previous)
  }

  const bumpDrink = (id: string) => {
    const drink = session.drinks.find((d) => d.id === id)
    setDrinks(session.drinks.map((d) => (d.id === id ? { ...d, qty: d.qty + 1 } : d)))
    if (drink) toast.success(`One more ${drink.typeId === "custom" ? drink.name : drink.vessel}`, { description: "Steady on." })
  }

  const clearDrinks = () => {
    const previous = session
    setDrinks([])
    withUndo("Tab cleared", previous)
  }

  const newNight = () => {
    const previous = session
    setSession({ ...newSession(now), timeMode: session.timeMode, startTouched: false })
    withUndo("Fresh night, clean slate", previous)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 sm:px-6 lg:pb-12">
      <header className="flex items-center justify-between gap-4 py-6 sm:py-8">
        <div className="flex items-center gap-3">
          <LogoMark className="size-11 drop-shadow-[0_0_14px_oklch(0.83_0.15_78/0.45)]" />
          <div>
            <h1 className="font-display text-2xl leading-none font-extrabold tracking-tight sm:text-3xl">
              <span className="neon motion-safe:animate-[flicker_6s_linear_infinite]">Sober</span>{" "}
              <span className="text-primary">O'Clock</span>
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">How long until you're good to drive?</p>
          </div>
        </div>
        <Button variant="outline" onClick={newNight} disabled={!session.drinks.length} aria-label="New night">
          <RotateCcw aria-hidden="true" />
          <span className="hidden sm:inline">New night</span>
        </Button>
      </header>

      <main className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-start">
        <div className="grid gap-6">
          <ProfileCard profile={profile} onChange={setProfile} />
          <TimeCard
            session={session}
            onChange={(patch) =>
              patchSession({
                ...patch,
                ...(patch.startTime !== undefined ? { startTouched: true } : {}),
              })
            }
            nowClock={toClock(nowMinutes)}
            elapsedMinutes={elapsedMinutes}
          />
          <DrinksCard drinks={session.drinks} onAdd={addDrink} onRemove={removeDrink} onBump={bumpDrink} onClear={clearDrinks} />
        </div>
        <div id="results" className="scroll-mt-4 lg:sticky lg:top-6">
          <ResultsPanel
            result={result}
            hasDrinks={hasDrinks}
            rawIngestedMl={rawIngestedMl}
            bodyWaterMl={bodyWaterMl}
            elapsedHours={elapsedHours}
            nowMinutesOfDay={referenceNow}
            startMinutesOfDay={startOfNight}
          />
        </div>
      </main>

      <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <HowItWorks />
        <footer className="grid content-start gap-3 text-sm text-muted-foreground lg:pt-11">
          <p className="rounded-xl border border-border bg-card/60 p-4 text-pretty">
            <strong className="text-foreground">An estimate, not a permission slip.</strong> Bodies vary, and this can be
            wrong in either direction. If you've been drinking and you're not sure, don't drive.
          </p>
          <p>Your details and drinks stay in this browser. Nothing is sent anywhere.</p>
        </footer>
      </div>

      <MobileSummary
        result={result}
        onShow={() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth" })}
      />
    </div>
  )
}
