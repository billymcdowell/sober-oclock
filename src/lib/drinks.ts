/**
 * The drink menu, copied from the original calculator's tables: the same four
 * drink types, strengths and glass sizes. Beer also has the usual UK serves, and
 * UK brands live in beers.ts.
 */

import { calcIngestedMl, STANDARD_DRINK_ML } from "./bac"

export type DrinkTypeId = "beer" | "wine" | "spirits" | "premix"

export interface Strength {
  id: string
  name: string
  abv: number
}

export interface Vessel {
  id: string
  name: string
  volumeMl: number
}

export interface DrinkType {
  id: DrinkTypeId
  name: string
  strengths: Strength[]
  vessels: Vessel[]
}

export const DRINK_TYPES: DrinkType[] = [
  {
    id: "beer",
    name: "Beer",
    strengths: [
      { id: "light", name: "Light", abv: 2.7 },
      { id: "mid", name: "Mid-strength", abv: 3.5 },
      { id: "heavy", name: "Heavy", abv: 4.8 },
    ],
    // The original's glasses, plus the usual UK serves, smallest first.
    vessels: [
      { id: "glass", name: "Glass", volumeMl: 200 },
      { id: "small-stubbie", name: "Small Stubbie", volumeMl: 250 },
      { id: "half-pint", name: "Half pint", volumeMl: 284 },
      { id: "pot", name: "Pot", volumeMl: 285 },
      { id: "stubbie-330", name: "Stubbie", volumeMl: 330 },
      { id: "stubbie-375", name: "Stubbie", volumeMl: 375 },
      { id: "can", name: "Can", volumeMl: 375 },
      { id: "two-thirds", name: "Two-thirds pint", volumeMl: 379 },
      { id: "schooner", name: "Schooner", volumeMl: 425 },
      { id: "uk-can", name: "Can", volumeMl: 440 },
      { id: "large-can", name: "Large can or bottle", volumeMl: 500 },
      { id: "pint", name: "British Pint Glass", volumeMl: 568 },
      { id: "large-bottle", name: "Large bottle", volumeMl: 660 },
    ],
  },
  {
    id: "wine",
    name: "Wine",
    strengths: [
      { id: "white", name: "White Wine", abv: 11.5 },
      { id: "champagne", name: "Champagne", abv: 12.5 },
      { id: "red", name: "Red Wine", abv: 13 },
      { id: "port", name: "Port", abv: 17.5 },
    ],
    vessels: [
      { id: "port-glass", name: "Port Glass", volumeMl: 60 },
      { id: "small-glass", name: "Small Wine Glass", volumeMl: 100 },
      { id: "glass", name: "Wine Glass", volumeMl: 150 },
      { id: "large-glass", name: "Large Wine Glass", volumeMl: 190 },
      { id: "mini-bottle", name: "Mini Bottle", volumeMl: 190 },
      { id: "half-bottle", name: "Half Wine Bottle", volumeMl: 375 },
      { id: "bottle", name: "Wine Bottle", volumeMl: 750 },
    ],
  },
  {
    id: "spirits",
    name: "Spirits",
    strengths: [
      { id: "aperitif", name: "Aperitif", abv: 22 },
      { id: "spirit", name: "Spirit", abv: 37 },
      { id: "top-shelf", name: "Top Shelf Spirit", abv: 40 },
      { id: "liqueur", name: "Liqueur", abv: 45 },
      { id: "overproof", name: "Overproof Spirit", abv: 50 },
    ],
    vessels: [
      { id: "half-nip", name: "Half Nip", volumeMl: 15 },
      { id: "nip", name: "Full Nip", volumeMl: 30 },
      { id: "double", name: "Double", volumeMl: 60 },
    ],
  },
  {
    id: "premix",
    name: "Pre-mix",
    strengths: [
      { id: "regular", name: "Spirit + Mix", abv: 5 },
      { id: "strong", name: "Spirit + Mix", abv: 8 },
    ],
    vessels: [
      { id: "small-bottle", name: "Small Bottle", volumeMl: 275 },
      { id: "bottle", name: "Bottle", volumeMl: 330 },
      { id: "small-can", name: "Small Can", volumeMl: 300 },
      { id: "can", name: "Can", volumeMl: 375 },
    ],
  },
]

export function drinkType(id: DrinkTypeId): DrinkType {
  return DRINK_TYPES.find((type) => type.id === id) ?? DRINK_TYPES[0]
}

/**
 * Units for a drink you enter yourself. The factors are the ones in the
 * original's metric converter.
 */
export const VOLUME_UNITS = [
  { id: "ml", label: "mL", ml: 1 },
  { id: "uk-oz", label: "UK fl oz", ml: 28.413018174 },
  { id: "us-oz", label: "US fl oz", ml: 29.573529563 },
  { id: "uk-pint", label: "UK pint", ml: 568.26036348 },
  { id: "us-pint", label: "US pint", ml: 473.176473 },
] as const

export type VolumeUnitId = (typeof VOLUME_UNITS)[number]["id"]

export interface LoggedDrink {
  id: string
  typeId: DrinkTypeId | "custom"
  /** What the drink is, such as "Heavy (4.8%)" or "Mystery punch (12%)". */
  name: string
  /** What it came in, such as "Schooner". */
  vessel: string
  /** The UK beer picked, such as "Carling, on tap". Missing for generic strengths and older saves. */
  brand?: string
  qty: number
  volumeMl: number
  abv: number
  addedAt: number
}

const sameDrink = (a: LoggedDrink, b: LoggedDrink) =>
  a.typeId === b.typeId &&
  a.name === b.name &&
  a.vessel === b.vessel &&
  a.brand === b.brand &&
  a.volumeMl === b.volumeMl &&
  a.abv === b.abv

/** The tab with `drink` added, as one more of a drink already on it where there is one. */
export function withDrink(drinks: readonly LoggedDrink[], drink: LoggedDrink): LoggedDrink[] {
  const match = drinks.find((d) => sameDrink(d, drink))
  if (!match) return [...drinks, drink]
  return drinks.map((d) => (d === match ? { ...d, qty: d.qty + drink.qty, addedAt: drink.addedAt } : d))
}

export function describeDrink(drink: LoggedDrink): string {
  return `${drink.qty} × ${formatNumber(drink.volumeMl)} mL ${drink.vessel} of ${drink.name}`
}

/** What a logged drink is called in the list and in toasts. */
export function drinkTitle(drink: Pick<LoggedDrink, "brand" | "typeId" | "name" | "vessel">): string {
  if (drink.brand) return drink.brand
  return drink.typeId === "custom" ? drink.name : drink.vessel
}

export function formatNumber(value: number, maxDecimals = 2): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: maxDecimals })
}

/** Standard drinks in `qty` of a drink, to two decimals. */
export function standardDrinks(qty: number, volumeMl: number, abv: number) {
  return Math.round((calcIngestedMl(qty, volumeMl, abv) / STANDARD_DRINK_ML) * 100 + Number.EPSILON) / 100
}

/** A logged drink's size, strength and standard drinks, as parts that each stay on one line. */
export function drinkDetails(drink: LoggedDrink): string[] {
  return [
    `${formatNumber(drink.volumeMl)} mL`,
    // A brand is the title already, so say what it came in and its strength.
    ...(drink.brand ? [drink.vessel.toLowerCase(), `${drink.abv}%`] : drink.typeId === "custom" ? [] : [drink.name]),
    `${formatNumber(standardDrinks(drink.qty, drink.volumeMl, drink.abv))} standard drinks`,
  ]
}
