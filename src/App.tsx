import { useCallback, useEffect, useRef, useState } from "react"
import {
  Beer,
  Calculator,
  ChartLine,
  CircleAlert,
  Clock,
  Plus,
  RotateCcw,
  Trash2,
  UserRound,
} from "lucide-react"
import { toast } from "sonner"

import { AddDrinkForm, type NewDrink } from "@/components/add-drink-form"
import { Answer, NightStats } from "@/components/answer"
import { AppShell, ScreenHeader, type AppShellHandle } from "@/components/app-shell"
import { Columns, DesktopSection, DesktopShell } from "@/components/desktop-shell"
import { Stepper } from "@/components/field"
import { InfoBody } from "@/components/how-it-works"
import { ListGroup, ListRow, Panel, Parts } from "@/components/list"
import { LogoMark } from "@/components/logo"
import { ProfileForm } from "@/components/profile-form"
import { TimeForm } from "@/components/time-form"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent } from "@/components/ui/sheet"
import { Toaster } from "@/components/ui/sonner"
import { useDesktop } from "@/hooks/use-desktop"
import { useNow } from "@/hooks/use-now"
import { usePersistentState } from "@/hooks/use-persistent-state"
import { useSheet } from "@/hooks/use-sheet"
import {
  alcoholMlInDrinks,
  bodyWaterFor,
  calculate,
  elapsedBetween,
  elapsedTimeHours,
  formatDuration,
  type DrinkAmount,
} from "@/lib/bac"
import { readAnswer } from "@/lib/answer"
import { drinkDetails, drinkTitle, formatNumber, standardDrinks, withDrink, type LoggedDrink } from "@/lib/drinks"
import { INFO, type InfoTopic } from "@/lib/info"
import { DEFAULT_SETTINGS, limitText, withUnit, type Measure, type Settings } from "@/lib/measure"
import {
  DEFAULT_PROFILE,
  isComplete,
  isStaleNight,
  newSession,
  profileHeightCm,
  profileSummary,
  profileWeightKg,
  type Profile,
  type Session,
} from "@/lib/state"
import { formatClockAfter, minutesOfDay, parseClock, toClock } from "@/lib/time"

const DEFAULT_TITLE = document.title
const TAB_BAR_TOAST_OFFSET = { bottom: "calc(6rem + env(safe-area-inset-bottom))" }

const CHEERS = [
  "Cheers!",
  "Down the hatch.",
  "Noted. No judgement.",
  "Bottoms up.",
  "Logged. Pace yourself.",
  "Your liver has been informed.",
]

const INFO_ICONS = { steps: Calculator, limits: CircleAlert }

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
  const [settings, setSettings] = usePersistentState<Settings>("sober-oclock:settings", DEFAULT_SETTINGS)
  const measure = settings.measure
  const now = useNow()
  const shell = useRef<AppShellHandle>(null)
  const desktop = useDesktop()
  const toastOffset = desktop ? undefined : TAB_BAR_TOAST_OFFSET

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
  const profileReady = isComplete(profile)
  const answer = { result, hasDrinks, profileReady, nowMinutesOfDay: referenceNow, measure }
  const { showNumbers, copy } = readAnswer(answer)
  const totalQty = session.drinks.reduce((sum, d) => sum + d.qty, 0)

  // The answer in the tab title, so it shows in the app switcher too.
  const resultTitle =
    showNumbers && result.tier !== null
      ? `${withUnit(result.bac!, measure)} · ${
          result.minutesToLimit! > 0 ? `Drive in ${formatDuration(result.minutesToLimit!)}` : copy.label
        }`
      : null
  useEffect(() => {
    document.title = resultTitle ? `${resultTitle} · Sober O'Clock` : DEFAULT_TITLE
  }, [resultTitle])

  // Sheets
  const [addOpen, setAddOpen] = useSheet()
  const [timeOpen, setTimeOpen] = useSheet()
  const [profileOpen, setProfileOpen] = useSheet()
  const [infoOpen, setInfoOpen] = useSheet()
  const [infoTopic, setInfoTopic] = useState<InfoTopic>("steps")
  const [drinkOpen, setDrinkOpen] = useSheet()
  // The drink as it was when its sheet opened, so the sheet can slide away after it's removed.
  const [openedDrink, setOpenedDrink] = useState<LoggedDrink | null>(null)
  const sheetDrink = session.drinks.find((d) => d.id === openedDrink?.id) ?? openedDrink

  // The desktop layout has the add form in the page, so a sheet left open as the window widens goes.
  useEffect(() => {
    if (desktop) setAddOpen(false)
  }, [desktop, setAddOpen])

  const openInfo = (topic: InfoTopic) => {
    setInfoTopic(topic)
    setInfoOpen(true)
  }
  const openDrink = (drink: LoggedDrink) => {
    setOpenedDrink(drink)
    setDrinkOpen(true)
  }

  // Drinks
  const forecast = (extra: DrinkAmount) => {
    // Adding to an old night starts a new one, from now.
    const stale = isStaleNight(session.drinks)
    const after = calculate({
      ...drinker,
      elapsedHours: stale ? 0 : elapsedHoursField,
      elapsedMinutes: stale ? 0 : elapsedMinutesField,
      drinks: [...(stale ? [] : session.drinks), extra],
    })
    if (after.minutesToLimit === null) return null
    if (after.minutesToLimit === 0) return `You'd stay under ${limitText(measure)}`
    return `Drive from around ${formatClockAfter(stale ? realNow : referenceNow, after.minutesToLimit)}`
  }

  const setDrinks = (drinks: LoggedDrink[]) => patchSession({ drinks })

  const addDrink = (drink: NewDrink) => {
    const logged: LoggedDrink = { ...drink, id: newId(), addedAt: Date.now() }
    const previous = session
    const staleNight = isStaleNight(session.drinks)
    const base = staleNight ? { ...newSession(now), timeMode: session.timeMode, startTouched: false } : session
    const startMinute = staleNight ? realNow : nowMinutes
    const firstOfNight = base.drinks.length === 0
    // Start the clock on the first drink, unless a start time was already set by hand.
    const startClock = firstOfNight && base.timeMode === "clock" && !base.startTouched
    setSession({
      ...base,
      drinks: withDrink(base.drinks, logged),
      ...(startClock ? { startTime: toClock(startMinute) } : {}),
    })
    setAddOpen(false)
    const title = `${drink.qty} × ${drinkTitle(drink)} added`
    if (staleNight) {
      toast.success(title, {
        description: startClock
          ? `New night, so last night's drinks are off the tab. Clock started at ${formatClockAfter(startMinute, 0)}.`
          : "New night, so last night's drinks are off the tab.",
        action: { label: "Undo", onClick: () => setSession(previous) },
      })
      return
    }
    toast.success(title, {
      description: startClock
        ? `Clock started at ${formatClockAfter(startMinute, 0)}. ${CHEERS[0]}`
        : CHEERS[Math.floor(Math.random() * CHEERS.length)],
    })
  }

  const withUndo = (message: string, previous: Session) =>
    toast(message, { action: { label: "Undo", onClick: () => setSession(previous) } })

  const removeDrink = (id: string) => {
    const previous = session
    setDrinkOpen(false)
    setDrinks(session.drinks.filter((d) => d.id !== id))
    withUndo("Drink removed", previous)
  }

  const setDrinkQty = (id: string, qty: number) =>
    setDrinks(session.drinks.map((d) => (d.id === id ? { ...d, qty } : d)))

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

  // How long, in a row that opens the time sheet.
  const timeRow =
    session.timeMode === "clock"
      ? {
          title: `First drink at ${formatClockAfter(startMinutes, 0)}`,
          detail:
            elapsedMinutes > 0
              ? `${formatDuration(elapsedMinutes)} ago${session.live ? "" : `, to ${formatClockAfter(nowMinutes, 0)}`}`
              : "Just getting started",
        }
      : {
          title: elapsedMinutes > 0 ? `Drinking for ${formatDuration(elapsedMinutes)}` : "How long you've been drinking",
          detail: elapsedMinutes > 0 ? "Set as time spent" : "Not set yet",
        }
  const timeListRow = (
    <ListRow icon={<Clock />} title={timeRow.title} detail={timeRow.detail} onClick={() => setTimeOpen(true)} />
  )
  const tabSummary = `${totalQty} ${totalQty === 1 ? "drink" : "drinks"}, ${formatNumber(result.standardDrinks)} standard`

  const addButton = (
    <Button size="lg" className="h-12 w-full text-lg font-bold" onClick={() => setAddOpen(true)}>
      <Plus aria-hidden="true" />
      Add a drink
    </Button>
  )
  const detailsButton = (
    <Button size="lg" className="h-12 w-full text-lg font-bold" onClick={() => setProfileOpen(true)}>
      <UserRound aria-hidden="true" />
      Add your details
    </Button>
  )

  const brand = (
    <header className="mb-8 flex items-center gap-3">
      <LogoMark className="size-10 shrink-0" />
      <h1 id="now-title" className="text-[1.75rem] leading-none font-extrabold tracking-[-0.02em]">
        Sober O'Clock
      </h1>
    </header>
  )

  // The tab
  const drinksSubtitle = hasDrinks ? tabSummary : "Nothing on the tab yet"
  const newNightButton = (
    <Button variant="outline" onClick={newNight} disabled={!session.drinks.length}>
      <RotateCcw aria-hidden="true" />
      New night
    </Button>
  )
  const tabGroup = (
    <ListGroup
      title="On the tab"
      action={
        session.drinks.length ? (
          <Button variant="ghost" size="sm" onClick={clearDrinks} className="-mr-3 text-muted-foreground">
            Clear all
          </Button>
        ) : null
      }
    >
      {session.drinks.length === 0 ? (
        <ListRow title="Your liver is bored" detail="Add what you've had and the countdown starts." />
      ) : null}
      {session.drinks.map((drink) => (
        <ListRow
          key={drink.id}
          icon={`${drink.qty}×`}
          title={drinkTitle(drink)}
          detail={<Parts parts={drinkDetails(drink)} />}
          label={`${drink.qty} × ${drinkTitle(drink)}. Change or remove`}
          onClick={() => openDrink(drink)}
        />
      ))}
      {/* On the desktop layout the add form is right beside the tab. */}
      {desktop ? null : (
        <ListRow icon={<Plus />} tone="action" title="Add a drink" onClick={() => setAddOpen(true)} />
      )}
    </ListGroup>
  )
  const timeGroup = <ListGroup title="Time">{timeListRow}</ListGroup>

  // Night
  const nightSubtitle = showNumbers
    ? `From your first drink at ${formatClockAfter(startOfNight, 0)}, down to zero`
    : `Your ${measure === "breath" ? "breath alcohol" : "BAC"} over the night, once there's something to plot`
  const nightStats = (wide: boolean) =>
    showNumbers && bodyWaterMl !== null ? (
      <NightStats
        result={result}
        nowMinutesOfDay={referenceNow}
        rawIngestedMl={rawIngestedMl}
        bodyWaterMl={bodyWaterMl}
        elapsedHours={elapsedHours}
        startMinutesOfDay={startOfNight}
        measure={measure}
        wide={wide}
      />
    ) : null

  // You
  const detailsGroup = (
    <ListGroup title="Your details">
      <ListRow
        icon={<UserRound />}
        title={profileReady ? "Age, sex, height and weight" : "Add your details"}
        detail={profileReady ? <Parts parts={profileSummary(profile)} /> : "Needed to work out your BAC"}
        onClick={() => setProfileOpen(true)}
      />
    </ListGroup>
  )
  const settingsGroup = (
    <ListGroup title="Settings">
      <li className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3">
        <span className="min-w-0">
          <span id="measure-label" className="block font-semibold">
            Measure in
          </span>
          <span className="block text-muted-foreground text-pretty">
            {measure === "breath" ? "µg per 100 mL of breath, like a breathalyser" : "% of blood, like a blood test"}
          </span>
        </span>
        <ToggleGroup
          type="single"
          variant="outline"
          spacing={0}
          value={measure}
          onValueChange={(value) => value && setSettings({ ...settings, measure: value as Measure })}
          aria-labelledby="measure-label"
        >
          <ToggleGroupItem value="blood" className="h-11 px-4">
            Blood
          </ToggleGroupItem>
          <ToggleGroupItem value="breath" className="h-11 px-4">
            Breath
          </ToggleGroupItem>
        </ToggleGroup>
      </li>
    </ListGroup>
  )
  const infoGroup = (
    <ListGroup title="How it works">
      {(Object.keys(INFO) as InfoTopic[]).map((topic) => {
        const Icon = INFO_ICONS[topic]
        return (
          <ListRow
            key={topic}
            icon={<Icon />}
            title={INFO[topic].title}
            detail={INFO[topic].detail}
            onClick={() => openInfo(topic)}
          />
        )
      })}
    </ListGroup>
  )
  const youSubtitle = "Saved on this device only."
  const disclaimer = (
    <p className="px-1 text-muted-foreground text-pretty">
      <strong className="font-extrabold text-foreground">An estimate, not a permission slip.</strong> Bodies vary, and
      this can be wrong in either direction. If you've been drinking and you're not sure, don't drive.
    </p>
  )

  const layout = desktop ? (
    <DesktopShell
      answer={
        <>
          {brand}
          <Answer {...answer}>{profileReady ? null : detailsButton}</Answer>
        </>
      }
    >
      <DesktopSection id="drinks" title="Drinks" subtitle={drinksSubtitle} action={newNightButton}>
        <Columns>
          <Panel title="Add a drink">
            <AddDrinkForm onAdd={addDrink} forecast={forecast} />
          </Panel>
          <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-8">
            {tabGroup}
            {timeGroup}
          </div>
        </Columns>
      </DesktopSection>
      <DesktopSection id="night" title="Your night" subtitle={nightSubtitle}>
        {nightStats(true) ?? (
          <div className="grid justify-items-center gap-3 rounded-[1.75rem] border-2 border-dashed border-border px-6 py-12 text-center">
            <ChartLine className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="text-muted-foreground text-balance">
              {profileReady
                ? "Add a drink and your night shows up here, from the first drink down to zero."
                : "Add your details and a drink, and your night shows up here."}
            </p>
          </div>
        )}
      </DesktopSection>
      <DesktopSection id="you" title="You" subtitle={youSubtitle}>
        <Columns>
          <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-8">
            {detailsGroup}
            {settingsGroup}
            {disclaimer}
          </div>
          {infoGroup}
        </Columns>
      </DesktopSection>
    </DesktopShell>
  ) : (
    <AppShell
      ref={shell}
      onAdd={() => setAddOpen(true)}
      screens={[
        {
          id: "now",
          label: "Now",
          icon: Clock,
          content: (
            <>
              {brand}
              <Answer {...answer}>
                {!profileReady ? (
                  detailsButton
                ) : !hasDrinks ? (
                  addButton
                ) : (
                  <ListGroup title="Tonight">
                    <ListRow
                      icon={<Beer />}
                      title={`${totalQty} ${totalQty === 1 ? "drink" : "drinks"} on the tab`}
                      detail={`${formatNumber(result.standardDrinks)} standard drinks`}
                      onClick={() => shell.current?.go("drinks")}
                    />
                    {timeListRow}
                  </ListGroup>
                )}
              </Answer>
            </>
          ),
        },
        {
          id: "drinks",
          label: "Drinks",
          icon: Beer,
          content: (
            <>
              <ScreenHeader id="drinks-title" title="Drinks" subtitle={drinksSubtitle} action={newNightButton} />
              <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
                {tabGroup}
                {timeGroup}
              </div>
            </>
          ),
        },
        {
          id: "night",
          label: "Night",
          icon: ChartLine,
          content: (
            <>
              <ScreenHeader id="night-title" title="Your night" subtitle={nightSubtitle} />
              {nightStats(false) ?? (
                <div className="grid gap-5 rounded-[1.75rem] bg-card px-5 py-6">
                  <div className="grid gap-1">
                    <p className="text-xl font-extrabold">{copy.title}</p>
                    <p className="text-muted-foreground text-pretty">{copy.line}</p>
                  </div>
                  {!profileReady ? detailsButton : addButton}
                </div>
              )}
            </>
          ),
        },
        {
          id: "you",
          label: "You",
          icon: UserRound,
          content: (
            <>
              <ScreenHeader id="you-title" title="You" subtitle={youSubtitle} />
              <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
                {detailsGroup}
                {settingsGroup}
                {infoGroup}
                {disclaimer}
              </div>
            </>
          ),
        },
      ]}
    />
  )

  return (
    <>
      {layout}

      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent title="Add a drink" onClose={() => setAddOpen(false)}>
          <AddDrinkForm onAdd={addDrink} forecast={forecast} />
        </SheetContent>
      </Sheet>

      <Sheet open={timeOpen} onOpenChange={setTimeOpen}>
        <SheetContent
          title="Drinking time"
          description="Your body clears about 10 mL of alcohol an hour, so the clock matters."
          onClose={() => setTimeOpen(false)}
        >
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
            <TimeForm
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
            <Button size="lg" className="h-12 w-full text-lg font-bold" onClick={() => setTimeOpen(false)}>
              Done
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={profileOpen} onOpenChange={setProfileOpen}>
        <SheetContent
          title="Your details"
          description="They set how much water your body has to spread the alcohol through."
          onClose={() => setProfileOpen(false)}
        >
          <ProfileForm profile={profile} onChange={setProfile} onDone={() => setProfileOpen(false)} />
        </SheetContent>
      </Sheet>

      <Sheet open={drinkOpen} onOpenChange={setDrinkOpen}>
        {sheetDrink ? (
          <SheetContent
            title={drinkTitle(sheetDrink)}
            description={
              sheetDrink.brand ? sheetDrink.vessel : sheetDrink.typeId === "custom" ? undefined : sheetDrink.name
            }
            onClose={() => setDrinkOpen(false)}
          >
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-2xl bg-well px-4 py-3.5">
                <div className="min-w-0">
                  <p className="font-semibold">How many</p>
                  <p className="text-muted-foreground tabular">
                    {formatNumber(standardDrinks(sheetDrink.qty, sheetDrink.volumeMl, sheetDrink.abv))} standard drinks
                  </p>
                </div>
                <Stepper
                  value={sheetDrink.qty}
                  onChange={(qty) => setDrinkQty(sheetDrink.id, qty)}
                  label="How many"
                />
              </div>
              <ListGroup well>
                <ListRow title="Strength" value={`${sheetDrink.abv}%`} />
                <ListRow title="Size of one" value={`${formatNumber(sheetDrink.volumeMl)} mL`} />
                <ListRow
                  title="Last added"
                  value={formatClockAfter(minutesOfDay(new Date(sheetDrink.addedAt)), 0)}
                />
              </ListGroup>
              <Button
                variant="destructive"
                size="lg"
                className="h-12 w-full text-lg font-bold"
                onClick={() => removeDrink(sheetDrink.id)}
              >
                <Trash2 aria-hidden="true" />
                Remove from the tab
              </Button>
            </div>
          </SheetContent>
        ) : null}
      </Sheet>

      <Sheet open={infoOpen} onOpenChange={setInfoOpen}>
        <SheetContent title={INFO[infoTopic].title} onClose={() => setInfoOpen(false)}>
          <InfoBody topic={infoTopic} />
        </SheetContent>
      </Sheet>

      <Toaster
        theme="dark"
        // On a phone, above the tab bar. The desktop layout has none, so toasts sit in the corner.
        position={desktop ? "bottom-right" : "bottom-center"}
        offset={toastOffset}
        mobileOffset={toastOffset}
        toastOptions={{
          classNames: {
            toast: "cn-toast",
            title: "text-base!",
            description: "text-base! text-muted-foreground!",
            actionButton: "h-11! px-4! text-base! rounded-lg! touch-manipulation",
          },
        }}
      />
    </>
  )
}
