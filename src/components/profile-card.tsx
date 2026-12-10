import { useEffect, useRef, useState } from "react"
import { Check, UserRound } from "lucide-react"

import { NumberField } from "@/components/field"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { switchUnits, type Profile, type Units } from "@/lib/state"
import type { Sex } from "@/lib/bac"

const isBad = (value: string) => value.trim() !== "" && !(parseInt(value) > 0)

export function ProfileCard({ profile, onChange }: { profile: Profile; onChange: (profile: Profile) => void }) {
  const set = (patch: Partial<Profile>) => onChange({ ...profile, ...patch })
  const saved = useSavedFlash(profile)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-lg">
          <UserRound className="size-5 text-primary" aria-hidden="true" />
          About you
        </CardTitle>
        <CardDescription className="flex items-center gap-1.5">
          {saved ? (
            <span className="flex items-center gap-1 text-[var(--tier-sober)] animate-in fade-in">
              <Check className="size-3.5" aria-hidden="true" /> Saved on this device
            </span>
          ) : (
            "Saved on this device, so you only fill this in once."
          )}
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            size="sm"
            variant="outline"
            spacing={0}
            value={profile.units}
            onValueChange={(units) => units && onChange(switchUnits(profile, units as Units))}
            aria-label="Units"
          >
            <ToggleGroupItem value="metric" className="px-2.5 text-xs">
              cm · kg
            </ToggleGroupItem>
            <ToggleGroupItem value="imperial" className="px-2.5 text-xs">
              ft · lb
            </ToggleGroupItem>
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-4 gap-y-5">
        <NumberField
          id="age"
          label="Age"
          unit="years"
          min={1}
          value={profile.age}
          onChange={(age) => set({ age })}
          placeholder="30"
          invalid={isBad(profile.age)}
        />
        <div className="grid gap-2">
          <Label id="sex-label">Sex</Label>
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            value={profile.sex}
            onValueChange={(sex) => sex && set({ sex: sex as Sex })}
            aria-labelledby="sex-label"
            className="w-full"
          >
            <ToggleGroupItem value="m" className="h-11 flex-1 data-[state=on]:bg-primary/15 data-[state=on]:text-primary">
              Male
            </ToggleGroupItem>
            <ToggleGroupItem value="f" className="h-11 flex-1 data-[state=on]:bg-primary/15 data-[state=on]:text-primary">
              Female
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        {profile.units === "metric" ? (
          <>
            <NumberField
              id="height"
              label="Height"
              unit="cm"
              min={1}
              value={profile.heightCm}
              onChange={(heightCm) => set({ heightCm })}
              placeholder="178"
              invalid={isBad(profile.heightCm)}
            />
            <NumberField
              id="weight"
              label="Weight"
              unit="kg"
              min={1}
              value={profile.weightKg}
              onChange={(weightKg) => set({ weightKg })}
              placeholder="80"
              invalid={isBad(profile.weightKg)}
            />
          </>
        ) : (
          <>
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm leading-none font-medium">Height</legend>
              <div className="grid grid-cols-2 gap-2">
                <NumberField
                  id="height-ft"
                  aria-label="Height, feet"
                  unit="ft"
                  min={0}
                  value={profile.heightFt}
                  onChange={(heightFt) => set({ heightFt })}
                  placeholder="5"
                  inputClassName="pr-8"
                />
                <NumberField
                  id="height-in"
                  aria-label="Height, inches"
                  unit="in"
                  min={0}
                  value={profile.heightIn}
                  onChange={(heightIn) => set({ heightIn })}
                  placeholder="10"
                  inputClassName="pr-8"
                />
              </div>
            </fieldset>
            <NumberField
              id="weight-lb"
              label="Weight"
              unit="lb"
              min={1}
              value={profile.weightLb}
              onChange={(weightLb) => set({ weightLb })}
              placeholder="175"
              invalid={isBad(profile.weightLb)}
            />
          </>
        )}
      </CardContent>
    </Card>
  )
}

/** True for a moment after the profile changes. */
function useSavedFlash(profile: Profile) {
  const [saved, setSaved] = useState(false)
  const first = useRef(true)
  const serialized = JSON.stringify(profile)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setSaved(true)
    const timer = window.setTimeout(() => setSaved(false), 1800)
    return () => window.clearTimeout(timer)
  }, [serialized])
  return saved
}
