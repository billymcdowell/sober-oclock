import { describe, expect, it } from "vitest"

import { isStaleNight, NEW_NIGHT_AFTER_MS } from "./state"

describe("isStaleNight", () => {
  const now = Date.UTC(2026, 11, 12, 19, 0)

  it("is false with nothing on the tab", () => {
    expect(isStaleNight([], now)).toBe(false)
  })

  it("is false while the night is still going", () => {
    expect(isStaleNight([{ addedAt: now - 5 * 60 * 60 * 1000 }], now)).toBe(false)
  })

  it("is true once the last drink is from an earlier night", () => {
    expect(isStaleNight([{ addedAt: now - 22 * 60 * 60 * 1000 }], now)).toBe(true)
    expect(isStaleNight([{ addedAt: now - NEW_NIGHT_AFTER_MS }], now)).toBe(true)
  })

  it("goes by the most recent drink", () => {
    expect(isStaleNight([{ addedAt: now - 20 * 60 * 60 * 1000 }, { addedAt: now - 60 * 1000 }], now)).toBe(false)
  })
})
