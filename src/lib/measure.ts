import { DRIVING_LIMIT } from "./bac"

/** What the reading is shown as: blood alcohol, or the breath alcohol a breathalyser reads. */
export type Measure = "blood" | "breath"

export interface Settings {
  measure: Measure
}

export const DEFAULT_SETTINGS: Settings = { measure: "blood" }

/**
 * The blood-to-breath ratio UK law uses: 80 mg per 100 mL of blood matches
 * 35 µg per 100 mL of breath, and 50 mg matches 22 µg.
 */
export const BLOOD_BREATH_RATIO = 2300

/** µg of alcohol per 100 mL of breath, from a BAC % (g per 100 mL of blood). */
export const breathFromBac = (bac: number) => (bac * 1_000_000) / BLOOD_BREATH_RATIO

/** The reading in the chosen measure: BAC % as is, or µg per 100 mL of breath. */
export const reading = (bac: number, measure: Measure) => (measure === "breath" ? breathFromBac(bac) : bac)

/** The number, at its usual precision: 0.052 for blood, 22.6 for breath. */
export const formatReading = (bac: number, measure: Measure) =>
  measure === "breath" ? breathFromBac(bac).toFixed(1) : bac.toFixed(3)

/** The unit shown after the number. */
export const unitFor = (measure: Measure) => (measure === "breath" ? "µg" : "%")

/** The number with its unit: "0.052%" or "22.6 µg". */
export const withUnit = (bac: number, measure: Measure) =>
  measure === "breath" ? `${formatReading(bac, measure)} µg` : `${formatReading(bac, measure)}%`

/** The limit as a bare number: 0.05, or 22 (21.7 µg rounds to the legal 22). */
export const limitNumber = (measure: Measure) =>
  measure === "breath" ? String(Math.round(breathFromBac(DRIVING_LIMIT))) : String(DRIVING_LIMIT)

/** The limit as it's said: "0.05%" or "22 µg". */
export const limitText = (measure: Measure) =>
  measure === "breath" ? `${limitNumber(measure)} µg` : `${limitNumber(measure)}%`

/** What the reading is called. */
export const readingName = (measure: Measure) => (measure === "breath" ? "Breath alcohol" : "Blood alcohol")

/** What the reading is called for short, in sentences. */
export const shortName = (measure: Measure) => (measure === "breath" ? "breath alcohol" : "BAC")

/** Text written for blood, with its limit and name changed to the chosen measure. */
export const inMeasure = (text: string, measure: Measure) =>
  measure === "blood"
    ? text
    : text
        .replaceAll(`${DRIVING_LIMIT}%`, limitText(measure))
        .replaceAll("A BAC", "A reading")
        .replaceAll("BAC", shortName(measure))
