import { Fragment, useEffect, useRef, useState } from "react"
import { Check, Pencil, UserRound } from "lucide-react"

import { NumberField } from "@/components/field"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { bodyWaterFor, type Sex } from "@/lib/bac"
import { profileHeightCm, profileWeightKg, switchUnits, type Profile, type Units } from "@/lib/state"

const isBad = (value: string) => value.trim() !== "" && !(parseInt(value) > 0)

const isComplete = (profile: Profile) =>
  bodyWaterFor({
    age: profile.age,
    sex: profile.sex,
    height: profileHeightCm(profile),
    weight: profileWeightKg(profile),
  }) !== null

/** The details as separate parts, so a line only breaks between them. */
function summary(profile: Profile) {
  return [
    `${profile.age} yrs`,
    profile.sex === "f" ? "Female" : "Male",
    ...(profile.units === "metric"
      ? [`${profile.heightCm} cm`, `${profile.weightKg} kg`]
      : [`${profile.heightFt || 0} ft ${profile.heightIn || 0} in`, `${profile.weightLb} lb`]),
  ]
}

export function ProfileCard({ profile, onChange }: { profile: Profile; onChange: (profile: Profile) => void }) {
  const complete = isComplete(profile)
  // Saved details start folded away, so a returning drinker goes straight to drinks.
  const [editing, setEditing] = useState(() => !complete)
  const set = (patch: Partial<Profile>) => onChange({ ...profile, ...patch })
  const saved = useSavedFlash(profile)

  if (!editing && complete) {
    return (
      <Card>
        <CardContent className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/12 text-primary">
            <UserRound className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg leading-tight font-semibold">About you</p>
            <p className="text-muted-foreground tabular">
              {/* Lines break only after a dot, never inside a part or before a dot. */}
              {summary(profile).map((part, i) => (
                <Fragment key={i}>
                  {i > 0 ? " · " : ""}
                  <span className="whitespace-nowrap">{part}</span>
                </Fragment>
              ))}
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => setEditing(true)}
            aria-label="Edit your details"
            className="w-11 px-0 sm:w-auto sm:px-4"
          >
            <Pencil aria-hidden="true" />
            <span className="hidden sm:inline">Edit</span>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 font-display text-xl">
          <UserRound className="size-5 text-primary" aria-hidden="true" />
          About you
        </CardTitle>
        <CardDescription className="flex min-h-6 items-center gap-1.5">
          {saved ? (
            <span className="flex items-center gap-1.5 text-[var(--tier-sober)] animate-in fade-in">
              <Check className="icon-regular size-4" aria-hidden="true" /> Saved on this device
            </span>
          ) : (
            "Saved on this device, so you only do this once."
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-3 gap-y-5">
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
            <ToggleGroupItem
              value="m"
              className="h-12 min-w-0 flex-1 px-1 data-[state=on]:bg-primary/15 data-[state=on]:text-primary"
            >
              Male
            </ToggleGroupItem>
            <ToggleGroupItem
              value="f"
              className="h-12 min-w-0 flex-1 px-1 data-[state=on]:bg-primary/15 data-[state=on]:text-primary"
            >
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
            <ToggleGroupItem value="metric" className="px-3.5 data-[state=on]:bg-muted">
              cm · kg
            </ToggleGroupItem>
            <ToggleGroupItem value="imperial" className="px-3.5 data-[state=on]:bg-muted">
              ft · lb
            </ToggleGroupItem>
          </ToggleGroup>
          {complete ? (
            <Button variant="secondary" onClick={() => setEditing(false)}>
              <Check aria-hidden="true" />
              Done
            </Button>
          ) : null}
        </div>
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
