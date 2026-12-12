import { describe, expect, it } from "vitest"

import { withDrink, type LoggedDrink } from "./drinks"

const pint: LoggedDrink = {
  id: "a",
  typeId: "beer",
  name: "Carling, on tap (4%)",
  vessel: "British Pint Glass",
  brand: "Carling, on tap",
  qty: 1,
  volumeMl: 568,
  abv: 4,
  addedAt: 1,
}

describe("withDrink", () => {
  it("adds to the row for the same drink instead of starting a new one", () => {
    const tab = withDrink([pint], { ...pint, id: "b", qty: 2, addedAt: 5 })
    expect(tab).toEqual([{ ...pint, qty: 3, addedAt: 5 }])
  })

  it("adds a new row for a different glass or strength", () => {
    expect(withDrink([pint], { ...pint, id: "b", vessel: "Half pint", volumeMl: 284 })).toHaveLength(2)
    expect(withDrink([pint], { ...pint, id: "b", brand: undefined, name: "Heavy (4%)" })).toHaveLength(2)
  })
})
