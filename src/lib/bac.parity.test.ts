import { describe, expect, it } from "vitest"

import reference from "./__fixtures__/rupissed-reference.json"
import { calculate, RUPISSED_LIMIT, type Tier } from "./bac"

// The status line the original shows for each tier.
const ORIGINAL_STATUS: Record<Tier, string> = {
  deadly: "You should be dead by now!",
  stupor: "You are probably unconscious.",
  blurry: "This page is probably out of focus.",
  sloppy: "Did you have trouble typing?",
  taxi: "Get a taxi",
  wait: "Leave it a while before you drive",
  lastCall: "If you're driving, stop drinking now",
  mellow: "Not even mellow!",
  sober: "",
}

// The original prints the time as `h + " hr "` then `m + " min"`.
function originalTime(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return (h > 0 ? `${h} hr ` : "") + (m > 0 ? `${m} min` : "")
}

interface ReferenceCase {
  input: {
    age: string
    sex: "m" | "f"
    height: string
    weight: string
    elapsedHours: string
    elapsedMinutes: string
    drinks: { qty: number; volume: string; abv: string }[]
  }
  output: {
    ingested: string
    standardDrinks: string
    remaining: string
    bloodAlcohol: string
    bac: string
    status: string
    time: string
    timeHidden: boolean
  }
}

const cases = reference.cases as ReferenceCase[]

describe("parity with rupissed.com", () => {
  it("has a useful number of captured cases", () => {
    expect(cases.length).toBeGreaterThanOrEqual(1000)
  })

  it.each(cases.map((c, i) => [i, c] as const))("case %i matches the live site", (_, { input, output }) => {
    const result = calculate({
      ...input,
      drinks: input.drinks.map((d) => ({ qty: d.qty, volumeMl: Number(d.volume), abv: Number(d.abv) })),
    }, RUPISSED_LIMIT)

    expect(`${result.ingestedMl} ml`).toBe(output.ingested)
    expect(result.ingestedMl > 0 ? `(= ${result.standardDrinks} Standard Drinks)` : "").toBe(
      output.standardDrinks,
    )

    if (result.bac === null) {
      expect(output.bloodAlcohol).toBe("Please fill out all the details above to see your BAC")
      expect(output.remaining).toBe("")
      return
    }

    expect(`${result.remainingMl} ml`).toBe(output.remaining)
    expect(String(result.bac)).toBe(output.bac)
    expect(ORIGINAL_STATUS[result.tier!]).toBe(output.status)
    expect(originalTime(result.minutesToLimit!)).toBe(output.time)
    expect(result.minutesToLimit === 0).toBe(output.timeHidden)
  })
})
