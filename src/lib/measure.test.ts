import { describe, expect, it } from "vitest"

import { breathFromBac, formatReading, inMeasure, limitText, withUnit } from "./measure"

describe("breath alcohol", () => {
  it("uses the UK ratio, so the UK limit of 80 mg in blood is 35 µg in breath", () => {
    expect(Math.round(breathFromBac(0.08))).toBe(35)
  })

  it("keeps 0.080% under 35 µg and 0.081% over it", () => {
    expect(formatReading(0.08, "breath")).toBe("34.8")
    expect(formatReading(0.081, "breath")).toBe("35.2")
  })

  it("writes the limit and the reading in the chosen measure", () => {
    expect(limitText("blood")).toBe("0.08%")
    expect(limitText("breath")).toBe("35 µg")
    expect(withUnit(0.082, "blood")).toBe("0.082%")
    expect(withUnit(0.082, "breath")).toBe("35.7 µg")
  })

  it("rewrites blood copy for breath", () => {
    expect(inMeasure("Under 0.08% but close.", "breath")).toBe("Under 35 µg but close.")
    expect(inMeasure("A BAC like this", "breath")).toBe("A reading like this")
    expect(inMeasure("Under 0.08% but close.", "blood")).toBe("Under 0.08% but close.")
  })
})
