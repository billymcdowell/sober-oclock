import { describe, expect, it } from "vitest"

import { clockInWords } from "./time"

const at = (clock: string) => {
  const [h, m] = clock.split(":").map(Number)
  return h * 60 + m
}

describe("clockInWords", () => {
  it.each([
    ["03:45", "quarter to four"],
    ["04:00", "four o'clock"],
    ["16:00", "four o'clock"],
    ["01:05", "five past one"],
    ["01:25", "twenty-five past one"],
    ["01:30", "half past one"],
    ["01:35", "twenty-five to two"],
    ["11:50", "ten to twelve"],
    ["23:45", "quarter to twelve"],
    ["00:00", "midnight"],
    ["12:00", "midday"],
    ["00:15", "quarter past twelve"],
    ["12:30", "half past twelve"],
  ])("says %s as %s", (clock, words) => {
    expect(clockInWords(at(clock))).toEqual({ words, exact: true })
  })

  it("rounds up to the next five minutes, never down", () => {
    expect(clockInWords(at("03:41"))).toEqual({ words: "quarter to four", exact: false })
    expect(clockInWords(at("03:46"))).toEqual({ words: "ten to four", exact: false })
    expect(clockInWords(at("03:56"))).toEqual({ words: "four o'clock", exact: false })
  })

  it("wraps past midnight", () => {
    expect(clockInWords(at("23:58"))).toEqual({ words: "midnight", exact: false })
    expect(clockInWords(1440 + at("02:30"))).toEqual({ words: "half past two", exact: true })
    expect(clockInWords(-15)).toEqual({ words: "quarter to twelve", exact: true })
  })
})
