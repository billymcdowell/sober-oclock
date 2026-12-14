/**
 * Blood alcohol engine.
 *
 * A line-for-line port of the calculator at https://www.rupissed.com
 * (its `blow.js`, version 180116). Every constant, every rounding step and the
 * order of every floating-point operation match the original, so the numbers
 * this app shows are the numbers that site shows for the same inputs.
 * `bac.parity.test.ts` checks this against outputs captured from the live site.
 *
 * Quirks kept on purpose so the results match:
 * - Age, height, weight and the elapsed hours and minutes go through
 *   `parseInt`, so 70.9 kg counts as 70 kg.
 * - The female body-water constant is +2.097. Watson's published formula uses
 *   -2.097, so this gives women about 4.2 L more body water than Watson does.
 * - The time to the limit is worked out from the BAC after it is rounded to
 *   three decimals.
 */

export const STANDARD_DRINK_G = 10
/** Grams of alcohol the body clears per hour, for everyone. */
export const METABOLIC_REMOVAL_RATE_GPH = 7.9
export const WATER_CONTENT_OF_BLOOD = 0.8157
export const ALCOHOL_SPECIFIC_GRAVITY = 0.79

export const STANDARD_DRINK_ML = STANDARD_DRINK_G / ALCOHOL_SPECIFIC_GRAVITY
export const METABOLIC_REMOVAL_RATE_MLPH =
  METABOLIC_REMOVAL_RATE_GPH / ALCOHOL_SPECIFIC_GRAVITY

/** The BAC the original counts down to, used only to check parity with it. */
export const RUPISSED_LIMIT = 0.05

/**
 * The BAC this app counts down to: the UK limit of 80 mg per 100 mL of blood,
 * or 35 µg per 100 mL of breath, in England, Wales and Northern Ireland.
 */
export const DRIVING_LIMIT = 0.08

export type Sex = "m" | "f"

export interface DrinkAmount {
  /** Number of drinks, a whole number above zero. */
  qty: number
  /** Size of one drink in mL. */
  volumeMl: number
  /** Alcohol by volume, as a percentage (4.8 means 4.8%). */
  abv: number
}

export interface BacInput {
  age: string | number | null | undefined
  sex: Sex
  /** Height in cm. */
  height: string | number | null | undefined
  /** Weight in kg. */
  weight: string | number | null | undefined
  elapsedHours: string | number | null | undefined
  elapsedMinutes: string | number | null | undefined
  drinks: readonly DrinkAmount[]
}

export type Tier =
  | "sober"
  | "mellow"
  | "lastCall"
  | "wait"
  | "taxi"
  | "sloppy"
  | "blurry"
  | "stupor"
  | "deadly"

export interface BacResult {
  /** Pure alcohol drunk, in mL, rounded to 2 decimals. */
  ingestedMl: number
  /** `ingestedMl` in 10 g standard drinks, rounded to 2 decimals. */
  standardDrinks: number
  /** Age, height or weight is missing or not above zero. */
  incompleteBio: boolean
  /** Alcohol still in the body, in mL, rounded to 2 decimals. Null when the details are incomplete. */
  remainingMl: number | null
  /** Blood alcohol as a percentage, rounded to 3 decimals. Null when the details are incomplete. */
  bac: number | null
  /** Minutes until the BAC is down to the limit. Null when the details are incomplete. */
  minutesToLimit: number | null
  tier: Tier | null
}

/** `parseInt` on whatever the form field holds, as the original does. */
function int(value: string | number | null | undefined): number {
  return parseInt(String(value ?? ""))
}

export function calcIngestedMl(numDrinks: number, vesselVolume: number, alcoholLevel: number): number {
  return numDrinks * vesselVolume * alcoholLevel * 0.01
}

export function alcoholMlInDrinks(drinks: readonly DrinkAmount[]): number {
  let totalAlcohol = 0
  for (let i = 0; i < drinks.length; i++) {
    totalAlcohol += calcIngestedMl(drinks[i].qty, drinks[i].volumeMl, drinks[i].abv)
  }
  return totalAlcohol
}

export function calcRemaining(ingested: number, elapsedTimeHours: number): number {
  return ingested - METABOLIC_REMOVAL_RATE_MLPH * elapsedTimeHours
}

/** Total body water in mL. */
export function calcBodyWater(height: number, weight: number, age: number, sex: Sex): number {
  const HEIGHT_FACTOR = sex == "m" ? 0.1074 : 0.1069
  const WEIGHT_FACTOR = sex == "m" ? 0.3362 : 0.2466
  const AGE_FACTOR = sex == "m" ? 0.09516 : 0
  const BODY_WATER_CONST = sex == "m" ? 2.447 : 2.097
  const h = HEIGHT_FACTOR * height
  const w = WEIGHT_FACTOR * weight
  const a = AGE_FACTOR * age
  return (h - a + w + BODY_WATER_CONST) * 1000
}

/** BAC as a percentage (g per 100 mL of blood). */
export function calcBac(alcoholMl: number, bodyWaterMl: number): number {
  const bloodMl = bodyWaterMl / WATER_CONTENT_OF_BLOOD
  const alcoholGrams = alcoholMl * ALCOHOL_SPECIFIC_GRAVITY
  return 100 * (alcoholGrams / bloodMl)
}

export function calcAlcoholRemainingFromBac(bac: number, bodyWaterMl: number): number {
  const bloodMl = bodyWaterMl / WATER_CONTENT_OF_BLOOD
  const alcoholGrams = (bloodMl * bac) / 100
  return alcoholGrams / ALCOHOL_SPECIFIC_GRAVITY
}

export function calcMinutesFromBac(bac: number, bodyWaterMl: number): number {
  if (bac <= 0) return 0
  const alcoholMl = calcAlcoholRemainingFromBac(bac, bodyWaterMl)
  return Math.ceil((alcoholMl * 60) / METABOLIC_REMOVAL_RATE_MLPH)
}

/**
 * The status band. The three bands round the limit move with it; at the
 * original's 0.05% they are its bands exactly.
 */
export function tierFor(bac: number, limit = DRIVING_LIMIT): Tier {
  if (bac > 0.35) return "deadly"
  if (bac > 0.26) return "stupor"
  if (bac > 0.19) return "blurry"
  if (bac > 0.12) return "sloppy"
  if (bac > Math.round((limit + 0.02) * 1000) / 1000) return "taxi"
  if (bac > limit) return "wait"
  if (bac > Math.round((limit - 0.015) * 1000) / 1000) return "lastCall"
  if (bac > 0.005) return "mellow"
  return "sober"
}

/** Elapsed time in hours, built the way the original reads its two boxes. */
export function elapsedTimeHours(hours: BacInput["elapsedHours"], minutes: BacInput["elapsedMinutes"]): number {
  return parseInt(String(hours || 0)) + parseInt(String(minutes || 0)) / 60
}

/** Body water in mL from the drinker's details, or null when one is missing. */
export function bodyWaterFor(input: Pick<BacInput, "age" | "sex" | "height" | "weight">): number | null {
  const age = int(input.age)
  const height = int(input.height)
  const weight = int(input.weight)
  if (!(age > 0 && height > 0 && weight > 0)) return null
  return calcBodyWater(height, weight, age, input.sex === "f" ? "f" : "m")
}

export function calculate(input: BacInput, limit = DRIVING_LIMIT): BacResult {
  let incompleteBio = false

  const age = int(input.age)
  if (!(age > 0)) incompleteBio = true
  const sex: Sex = input.sex === "f" ? "f" : "m"
  const height = int(input.height)
  if (!(height > 0)) incompleteBio = true
  const weight = int(input.weight)
  if (!(weight > 0)) incompleteBio = true

  const ingestedMl = alcoholMlInDrinks(input.drinks)
  const outputIngestedMl = Math.round(ingestedMl * 100) / 100
  const outputStandardDrinks =
    Math.round((ingestedMl / STANDARD_DRINK_ML) * 100 + Number.EPSILON) / 100

  let remainingMl: number | null
  let bac: number | null
  let minutesToLimit: number | null

  if (ingestedMl === 0) {
    remainingMl = 0
    bac = 0
    minutesToLimit = 0
  } else if (incompleteBio) {
    remainingMl = null
    bac = null
    minutesToLimit = null
  } else {
    const elapsedTime = elapsedTimeHours(input.elapsedHours, input.elapsedMinutes)
    let remaining = calcRemaining(ingestedMl, elapsedTime)
    if (remaining < 0) remaining = 0
    const bodyWaterMl = calcBodyWater(height, weight, age, sex)
    const rawBac = calcBac(remaining, bodyWaterMl)

    remainingMl = Math.round(remaining * 100) / 100
    bac = Math.round(rawBac * 1000) / 1000
    minutesToLimit = calcMinutesFromBac(bac - limit, bodyWaterMl)
  }

  return {
    ingestedMl: outputIngestedMl,
    standardDrinks: outputStandardDrinks,
    incompleteBio,
    remainingMl,
    bac,
    minutesToLimit,
    tier: bac === null ? null : tierFor(bac, limit),
  }
}

/** "2 hr 35 min", leaving out a zero part, as the original prints it. */
export function formatDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return [(hours > 0 ? `${hours} hr` : ""), (minutes > 0 ? `${minutes} min` : "")]
    .filter(Boolean)
    .join(" ")
}

/**
 * Minutes between two times of day, wrapping past midnight, as the original
 * works out "I started drinking at" to "The time is now".
 */
export function elapsedBetween(startMinutesOfDay: number, nowMinutesOfDay: number): number {
  const elapsed =
    nowMinutesOfDay >= startMinutesOfDay
      ? nowMinutesOfDay - startMinutesOfDay
      : 24 * 60 + nowMinutesOfDay - startMinutesOfDay
  return elapsed >= 0 ? elapsed : 0
}

/** BAC (unrounded) at a point in time, for the sobering-up chart. */
export function bacAtHours(ingestedMl: number, hours: number, bodyWaterMl: number): number {
  const remaining = Math.max(0, calcRemaining(ingestedMl, hours))
  return calcBac(remaining, bodyWaterMl)
}
