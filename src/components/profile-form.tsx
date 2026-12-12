import { useEffect, useRef, useState } from "react"
import { Check } from "lucide-react"

import { NumberField } from "@/components/field"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { Sex } from "@/lib/bac"
import { isComplete, switchUnits, type Profile, type Units } from "@/lib/state"

const isBad = (value: string) => value.trim() !== "" && !(parseInt(value) > 0)

export function ProfileForm({
  profile,
  onChange,
  onDone,
}: {
  profile: Profile
  onChange: (profile: Profile) => void
  onDone: () => void
}) {
  const complete = isComplete(profile)
  const set = (patch: Partial<Profile>) => onChange({ ...profile, ...patch })
  const saved = useSavedFlash(profile)

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-x-3 gap-y-5">
        <NumberField
          id="age"
          label="Age"
          unit="yrs"
          min={1}
          inputMode="numeric"
          value={profile.age}
          onChange={(age) => set({ age })}
          placeholder="30"
          invalid={isBad(profile.age)}
          error="Enter your age in years."
        />
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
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
            <ToggleGroupItem value="m" className="h-12 min-w-0 flex-1 px-1">
              Male
            </ToggleGroupItem>
            <ToggleGroupItem value="f" className="h-12 min-w-0 flex-1 px-1">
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
              error="Enter your height in cm."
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
              error="Enter your weight in kg."
            />
          </>
        ) : (
          <>
            <fieldset className="col-span-2 grid min-w-0 gap-2 sm:col-span-1">
              <legend className="mb-2 text-base leading-tight font-medium">Height</legend>
              <div className="grid grid-cols-2 gap-3">
                <NumberField
                  id="height-ft"
                  aria-label="Height, feet"
                  unit="ft"
                  min={0}
                  inputMode="numeric"
                  value={profile.heightFt}
                  onChange={(heightFt) => set({ heightFt })}
                  placeholder="5"
                  inputClassName="pr-10"
                />
                <NumberField
                  id="height-in"
                  aria-label="Height, inches"
                  unit="in"
                  min={0}
                  value={profile.heightIn}
                  onChange={(heightIn) => set({ heightIn })}
                  placeholder="10"
                  inputClassName="pr-10"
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
              error="Enter your weight in lb."
              className="col-span-2 sm:col-span-1"
            />
          </>
        )}
        <div className="col-span-2 flex flex-wrap items-center justify-between gap-3">
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={0}
            value={profile.units}
            onValueChange={(units) => units && onChange(switchUnits(profile, units as Units))}
            aria-label="Units"
          >
            <ToggleGroupItem value="metric" className="px-3.5">
              cm and kg
            </ToggleGroupItem>
            <ToggleGroupItem value="imperial" className="px-3.5">
              ft and lb
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>
      <div className="grid gap-3">
        <Button size="lg" className="h-12 w-full text-lg font-bold" onClick={onDone} disabled={!complete}>
          <Check aria-hidden="true" />
          Done
        </Button>
        <p className="flex min-h-6 items-center justify-center gap-1.5 text-center text-muted-foreground text-pretty">
          {saved ? (
            <span className="flex items-center gap-1.5 text-foreground animate-in fade-in">
              <Check className="size-4" aria-hidden="true" /> Saved on this device
            </span>
          ) : complete ? (
            "Saved on this device, so you only do this once."
          ) : (
            "Fill in all four to see your BAC."
          )}
        </p>
      </div>
    </div>
  )
}

/** True for a moment after the profile changes. */
function useSavedFlash(profile: Profile) {
  const [saved, setSaved] = useState(false)
  const serialized = JSON.stringify(profile)
  // Compare with the last value seen, not a first-run flag: Strict Mode runs effects twice on mount.
  const last = useRef(serialized)
  useEffect(() => {
    if (last.current === serialized) return
    last.current = serialized
    setSaved(true)
    const timer = window.setTimeout(() => setSaved(false), 1800)
    return () => window.clearTimeout(timer)
  }, [serialized])
  return saved
}
