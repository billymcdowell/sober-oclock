import { describe, expect, it } from "vitest"

import {
  calcBodyWater,
  calculate,
  elapsedBetween,
  formatDuration,
  RUPISSED_LIMIT,
  STANDARD_DRINK_ML,
  tierFor,
} from "./bac"

const schooner = { qty: 1, volumeMl: 425, abv: 4.8 }
const me = { age: 30, sex: "m" as const, height: 180, weight: 80 }

describe("calculate", () => {
  it("works through a worked example", () => {
    // 3 schooners of heavy beer = 61.2 mL of alcohol, 1.5 hours ago.
    const result = calculate({ ...me, elapsedHours: 1, elapsedMinutes: 30, drinks: [{ ...schooner, qty: 3 }] })
    expect(result.ingestedMl).toBe(61.2)
    expect(result.standardDrinks).toBe(4.83)
    expect(result.remainingMl).toBe(46.2)
    // Body water: 0.1074*180 - 0.09516*30 + 0.3362*80 + 2.447 = 45.8202 L
    expect(calcBodyWater(180, 80, 30, "m")).toBeCloseTo(45820.2, 6)
    expect(result.bac).toBe(0.065)
    // Under the UK's 0.08%.
    expect(result.tier).toBe("mellow")
    expect(result.minutesToLimit).toBe(0)
    // Over the original's 0.05%.
    const original = calculate({ ...me, elapsedHours: 1, elapsedMinutes: 30, drinks: [{ ...schooner, qty: 3 }] }, RUPISSED_LIMIT)
    expect(original.tier).toBe("wait")
    expect(original.minutesToLimit).toBe(64)
  })

  it("reports zero for no drinks, even with details missing", () => {
    const result = calculate({ age: "", sex: "m", height: "", weight: "", elapsedHours: 0, elapsedMinutes: 0, drinks: [] })
    expect(result).toMatchObject({ ingestedMl: 0, bac: 0, remainingMl: 0, minutesToLimit: 0, tier: "sober" })
  })

  it("asks for details when drinks are logged but a detail is missing", () => {
    const result = calculate({ ...me, weight: "", elapsedHours: 0, elapsedMinutes: 0, drinks: [schooner] })
    expect(result.incompleteBio).toBe(true)
    expect(result.bac).toBeNull()
    expect(result.ingestedMl).toBe(20.4)
  })

  it("truncates details like parseInt does", () => {
    const exact = calculate({ ...me, elapsedHours: 0, elapsedMinutes: 0, drinks: [schooner] })
    const fractional = calculate({ ...me, weight: "80.9", height: 180.99, elapsedHours: "0.9", elapsedMinutes: 0, drinks: [schooner] })
    expect(fractional.bac).toBe(exact.bac)
  })

  it("never lets the alcohol left go below zero", () => {
    const result = calculate({ ...me, elapsedHours: 12, elapsedMinutes: 0, drinks: [schooner] })
    expect(result.remainingMl).toBe(0)
    expect(result.bac).toBe(0)
    expect(result.minutesToLimit).toBe(0)
  })

  it("uses the original's +2.097 constant for women", () => {
    // Watson's formula would subtract 2.097 L; the original adds it.
    expect(calcBodyWater(165, 60, 30, "f")).toBeCloseTo((0.1069 * 165 + 0.2466 * 60 + 2.097) * 1000, 6)
  })

  it("counts a 10 g standard drink as 12.66 mL", () => {
    expect(STANDARD_DRINK_ML).toBeCloseTo(12.658, 3)
  })
})

describe("tierFor", () => {
  it("uses the original thresholds, exclusive at each edge", () => {
    expect(tierFor(0, RUPISSED_LIMIT)).toBe("sober")
    expect(tierFor(0.005, RUPISSED_LIMIT)).toBe("sober")
    expect(tierFor(0.006, RUPISSED_LIMIT)).toBe("mellow")
    expect(tierFor(0.035, RUPISSED_LIMIT)).toBe("mellow")
    expect(tierFor(0.036, RUPISSED_LIMIT)).toBe("lastCall")
    expect(tierFor(0.05, RUPISSED_LIMIT)).toBe("lastCall")
    expect(tierFor(0.051, RUPISSED_LIMIT)).toBe("wait")
    expect(tierFor(0.071, RUPISSED_LIMIT)).toBe("taxi")
    expect(tierFor(0.121, RUPISSED_LIMIT)).toBe("sloppy")
    expect(tierFor(0.191, RUPISSED_LIMIT)).toBe("blurry")
    expect(tierFor(0.261, RUPISSED_LIMIT)).toBe("stupor")
    expect(tierFor(0.351, RUPISSED_LIMIT)).toBe("deadly")
  })

  it("moves the bands round the limit to the UK's 0.08%", () => {
    expect(tierFor(0.065)).toBe("mellow")
    expect(tierFor(0.066)).toBe("lastCall")
    expect(tierFor(0.08)).toBe("lastCall")
    expect(tierFor(0.081)).toBe("wait")
    expect(tierFor(0.1)).toBe("wait")
    expect(tierFor(0.101)).toBe("taxi")
    expect(tierFor(0.121)).toBe("sloppy")
  })
})

describe("elapsedBetween", () => {
  it("wraps past midnight", () => {
    expect(elapsedBetween(20 * 60, 23 * 60 + 30)).toBe(210)
    expect(elapsedBetween(22 * 60, 1 * 60 + 15)).toBe(195)
    expect(elapsedBetween(600, 600)).toBe(0)
  })
})

describe("formatDuration", () => {
  it("leaves out zero parts", () => {
    expect(formatDuration(155)).toBe("2 hr 35 min")
    expect(formatDuration(120)).toBe("2 hr")
    expect(formatDuration(9)).toBe("9 min")
  })
})
