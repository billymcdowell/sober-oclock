import { describe, expect, it } from "vitest"

import { breathFromBac, formatReading, inMeasure, limitText, withUnit } from "./measure"

describe("breath alcohol", () => {
  it("uses the UK ratio, so the UK limits line up", () => {
    expect(breathFromBac(0.08)).toBeCloseTo(34.8, 1) // 35 µg in law
    expect(Math.round(breathFromBac(0.05))).toBe(22)
  })

  it("keeps 0.050% under 22 µg and 0.051% over it", () => {
    expect(formatReading(0.05, "breath")).toBe("21.7")
    expect(formatReading(0.051, "breath")).toBe("22.2")
  })

  it("writes the limit and the reading in the chosen measure", () => {
    expect(limitText("blood")).toBe("0.05%")
    expect(limitText("breath")).toBe("22 µg")
    expect(withUnit(0.052, "blood")).toBe("0.052%")
    expect(withUnit(0.052, "breath")).toBe("22.6 µg")
  })

  it("rewrites blood copy for breath", () => {
    expect(inMeasure("Under 0.05% but close.", "breath")).toBe("Under 22 µg but close.")
    expect(inMeasure("A BAC like this", "breath")).toBe("A reading like this")
    expect(inMeasure("Under 0.05% but close.", "blood")).toBe("Under 0.05% but close.")
  })
})
