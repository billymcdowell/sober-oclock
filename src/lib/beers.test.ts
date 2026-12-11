import { describe, expect, it } from "vitest"

import { BEER_STYLES, beerLabel, UK_BEERS } from "./beers"

describe("UK beers", () => {
  it("has a unique id for every entry", () => {
    const ids = UK_BEERS.map((beer) => beer.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("has a unique label for every entry, so two picks never look the same", () => {
    const labels = UK_BEERS.map(beerLabel)
    expect(new Set(labels).size).toBe(labels.length)
  })

  it("keeps every strength in a believable range for beer", () => {
    for (const beer of UK_BEERS) {
      expect(beer.abv, beer.id).toBeGreaterThan(0.5)
      expect(beer.abv, beer.id).toBeLessThan(12)
    }
  })

  it("files every beer under a style the picker shows", () => {
    const styles = new Set(BEER_STYLES.map((style) => style.id))
    for (const beer of UK_BEERS) expect(styles.has(beer.style), beer.id).toBe(true)
  })
})
