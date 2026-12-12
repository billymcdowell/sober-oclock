import { bodyWaterFor, type Sex } from "./bac"
import type { LoggedDrink } from "./drinks"
import { minutesOfDay, toClock } from "./time"

export type Units = "metric" | "imperial"

/** The drinker's details, saved on this device. */
export interface Profile {
  age: string
  sex: Sex
  units: Units
  heightCm: string
  weightKg: string
  heightFt: string
  heightIn: string
  weightLb: string
}

export const DEFAULT_PROFILE: Profile = {
  age: "",
  sex: "m",
  units: "metric",
  heightCm: "",
  weightKg: "",
  heightFt: "",
  heightIn: "",
  weightLb: "",
}

const CM_PER_INCH = 2.54
const KG_PER_LB = 0.45359237

const num = (value: string) => (value.trim() === "" ? NaN : Number(value))

/** Height in cm as the engine reads it, from whichever units are showing. */
export function profileHeightCm(profile: Profile): string {
  if (profile.units === "metric") return profile.heightCm
  const ft = num(profile.heightFt)
  const inches = num(profile.heightIn)
  if (Number.isNaN(ft) && Number.isNaN(inches)) return ""
  return String(((Number.isNaN(ft) ? 0 : ft) * 12 + (Number.isNaN(inches) ? 0 : inches)) * CM_PER_INCH)
}

/** Weight in kg as the engine reads it, from whichever units are showing. */
export function profileWeightKg(profile: Profile): string {
  if (profile.units === "metric") return profile.weightKg
  const lb = num(profile.weightLb)
  return Number.isNaN(lb) ? "" : String(lb * KG_PER_LB)
}

/** Switch units, carrying the current height and weight across. */
export function switchUnits(profile: Profile, units: Units): Profile {
  if (units === profile.units) return profile
  if (units === "imperial") {
    const cm = num(profile.heightCm)
    const kg = num(profile.weightKg)
    let ft = "", inches = "", lb = ""
    if (!Number.isNaN(cm)) {
      const total = Math.round(cm / CM_PER_INCH)
      ft = String(Math.floor(total / 12))
      inches = String(total % 12)
    }
    if (!Number.isNaN(kg)) lb = String(Math.round(kg / KG_PER_LB))
    return { ...profile, units, heightFt: ft, heightIn: inches, weightLb: lb }
  }
  const cm = profileHeightCm(profile)
  const kg = profileWeightKg(profile)
  return {
    ...profile,
    units,
    heightCm: cm === "" ? "" : String(Math.round(Number(cm))),
    weightKg: kg === "" ? "" : String(Math.round(Number(kg))),
  }
}

export type TimeMode = "clock" | "duration"

/** Tonight's drinking session, also saved so a refresh doesn't lose it. */
export interface Session {
  drinks: LoggedDrink[]
  timeMode: TimeMode
  /** "HH:MM" of the first drink. */
  startTime: string
  /** "HH:MM" used when `live` is off. */
  nowTime: string
  /** Follow the real clock for "the time is now". */
  live: boolean
  durationHours: string
  durationMinutes: string
}

/**
 * Drinks this long after the last one start a new night. Otherwise tonight's
 * drinks would count from last night's first drink and look burned off already.
 */
export const NEW_NIGHT_AFTER_MS = 12 * 60 * 60 * 1000

/** Whether the drinks on the tab are from an earlier night. */
export function isStaleNight(drinks: readonly Pick<LoggedDrink, "addedAt">[], now = Date.now()): boolean {
  if (drinks.length === 0) return false
  const lastAdded = Math.max(...drinks.map((d) => d.addedAt))
  return now - lastAdded >= NEW_NIGHT_AFTER_MS
}

export function newSession(now = new Date()): Session {
  const clock = toClock(minutesOfDay(now))
  return {
    drinks: [],
    timeMode: "clock",
    startTime: clock,
    nowTime: clock,
    live: true,
    durationHours: "0",
    durationMinutes: "0",
  }
}

/** Whether there's enough to work out body water, and so a BAC. */
export const isComplete = (profile: Profile) =>
  bodyWaterFor({
    age: profile.age,
    sex: profile.sex,
    height: profileHeightCm(profile),
    weight: profileWeightKg(profile),
  }) !== null

/** The details as separate parts, so a line only breaks between them. */
export function profileSummary(profile: Profile) {
  return [
    `${profile.age} years old`,
    profile.sex === "f" ? "female" : "male",
    ...(profile.units === "metric"
      ? [`${profile.heightCm} cm`, `${profile.weightKg} kg`]
      : [`${profile.heightFt || 0} ft ${profile.heightIn || 0} in`, `${profile.weightLb} lb`]),
  ]
}
