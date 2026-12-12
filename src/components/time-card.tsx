import { Clock } from "lucide-react"

import { NumberField } from "@/components/field"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDuration } from "@/lib/bac"
import type { Session, TimeMode } from "@/lib/state"
import { parseClock } from "@/lib/time"

export function TimeCard({
  session,
  onChange,
  nowClock,
  elapsedMinutes,
}: {
  session: Session
  onChange: (patch: Partial<Session>) => void
  /** "HH:MM" shown in the "Time now" box. */
  nowClock: string
  elapsedMinutes: number
}) {
  const start = parseClock(session.startTime)
  const now = parseClock(nowClock)
  // A start later than now wraps to yesterday. Past 12 hours that's far more likely a slip than a long session.
  const startsLater =
    session.timeMode === "clock" && start !== null && now !== null && start > now && elapsedMinutes >= 12 * 60
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-xl">
          <Clock className="size-5 text-primary" aria-hidden="true" />
          How long you've been drinking
        </CardTitle>
        <CardDescription>Your body clears about 10 mL of alcohol an hour, so the clock matters.</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <Tabs
          value={session.timeMode}
          onValueChange={(timeMode) => onChange({ timeMode: timeMode as TimeMode })}
          className="min-w-0 gap-4"
        >
          <TabsList className="w-full">
            <TabsTrigger value="clock">By the clock</TabsTrigger>
            <TabsTrigger value="duration">Time spent</TabsTrigger>
          </TabsList>
          <TabsContent value="clock" className="grid gap-4">
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
                <Label htmlFor="start-time">First drink</Label>
                <Input
                  id="start-time"
                  type="time"
                  value={session.startTime}
                  onChange={(event) => event.target.value && onChange({ startTime: event.target.value })}
                  className="h-12 tabular"
                />
              </div>
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
                <Label htmlFor="now-time">Time now</Label>
                <Input
                  id="now-time"
                  type="time"
                  value={nowClock}
                  disabled={session.live}
                  onChange={(event) => event.target.value && onChange({ nowTime: event.target.value })}
                  className="h-12 tabular disabled:opacity-100"
                />
              </div>
            </div>
            <label
              htmlFor="live-clock"
              className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-xl bg-muted/60 px-4 py-2.5"
            >
              <span className="min-w-0">
                <span className="block font-medium">Live clock</span>
                <span className="block text-muted-foreground">Keep "time now" on the real time</span>
              </span>
              <Switch
                id="live-clock"
                checked={session.live}
                onCheckedChange={(live) => onChange({ live, nowTime: nowClock })}
              />
            </label>
          </TabsContent>
          <TabsContent value="duration" className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
            <NumberField
              id="elapsed-hours"
              label="Hours"
              unit="hr"
              min={0}
              step={1}
              inputMode="numeric"
              value={session.durationHours}
              onChange={(durationHours) => onChange({ durationHours })}
              placeholder="0"
            />
            <NumberField
              id="elapsed-minutes"
              label="Minutes"
              unit="min"
              min={0}
              max={59}
              step={5}
              inputMode="numeric"
              value={session.durationMinutes}
              onChange={(durationMinutes) => onChange({ durationMinutes })}
              placeholder="0"
            />
          </TabsContent>
        </Tabs>
        {startsLater ? (
          <p className="text-destructive" role="status">
            Your first drink is set after the time now, so this counts from yesterday. Check both times.
          </p>
        ) : null}
        <p className="text-muted-foreground">
          {elapsedMinutes > 0 ? (
            <>
              On the drink for{" "}
              <strong className="font-semibold text-foreground tabular">{formatDuration(elapsedMinutes)}</strong>
              {session.timeMode === "clock" && session.live ? ", and counting." : "."}
            </>
          ) : (
            <>
              Just getting started.{" "}
              {session.timeMode === "clock" ? "Set when you had your first drink." : "Set how long you've been drinking."}
            </>
          )}
        </p>
      </CardContent>
    </Card>
  )
}
