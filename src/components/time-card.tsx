import { Clock } from "lucide-react"

import { NumberField } from "@/components/field"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDuration } from "@/lib/bac"
import type { Session, TimeMode } from "@/lib/state"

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
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-lg">
          <Clock className="size-5 text-primary" aria-hidden="true" />
          How long you've been drinking
        </CardTitle>
        <CardDescription>Your body clears about 10 mL of alcohol an hour, so the clock matters.</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-[minmax(0,1fr)] gap-5">
        <Tabs value={session.timeMode} onValueChange={(timeMode) => onChange({ timeMode: timeMode as TimeMode })} className="min-w-0">
          <TabsList className="h-10! w-full">
            <TabsTrigger value="clock">By the clock</TabsTrigger>
            <TabsTrigger value="duration">Hours and minutes</TabsTrigger>
          </TabsList>
          <TabsContent value="clock" className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
            <div className="grid gap-2">
              <Label htmlFor="start-time">First drink at</Label>
              <Input
                id="start-time"
                type="time"
                value={session.startTime}
                onChange={(event) => event.target.value && onChange({ startTime: event.target.value })}
                className="h-11 text-base tabular"
              />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="now-time">Time now</Label>
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Switch
                    size="sm"
                    checked={session.live}
                    onCheckedChange={(live) => onChange({ live, nowTime: nowClock })}
                    aria-label="Follow the real clock"
                  />
                  Live
                </label>
              </div>
              <Input
                id="now-time"
                type="time"
                value={nowClock}
                disabled={session.live}
                onChange={(event) => event.target.value && onChange({ nowTime: event.target.value })}
                className="h-11 text-base tabular disabled:opacity-100"
              />
            </div>
          </TabsContent>
          <TabsContent value="duration" className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
            <NumberField
              id="elapsed-hours"
              label="Hours"
              unit="hr"
              min={0}
              step={1}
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
              value={session.durationMinutes}
              onChange={(durationMinutes) => onChange({ durationMinutes })}
              placeholder="0"
            />
          </TabsContent>
        </Tabs>
        <p className="rounded-lg bg-muted/60 px-3 py-2.5 text-sm text-muted-foreground">
          {elapsedMinutes > 0 ? (
            <>
              On the drink for <strong className="font-semibold text-foreground tabular">{formatDuration(elapsedMinutes)}</strong>
              {session.timeMode === "clock" && session.live ? ", and counting." : "."}
            </>
          ) : (
            <>Just getting started. Set when you had your first drink.</>
          )}
        </p>
      </CardContent>
    </Card>
  )
}
