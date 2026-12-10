#!/usr/bin/env node
// Captures reference results from the live calculator at rupissed.com, so
// src/lib/bac.parity.test.ts can check this app's engine against it.
//
// It loads the page once in headless Chromium, then for each generated case
// fills in the drinker and time fields, sets the drink list, calls the page's
// own rupCalculate() and reads back the text it shows.
//
//   CHROMIUM_PATH=/path/to/chrome node scripts/capture-reference.mjs [count]
//
// Without CHROMIUM_PATH it uses the browser Playwright would download.

import { writeFileSync } from "node:fs"
import { chromium } from "playwright-core"

const COUNT = Number(process.argv[2] ?? 4000)
const OUT = new URL("../src/lib/__fixtures__/rupissed-reference.json", import.meta.url)

// Presets from the original's drop-downs: [name, abv] and [vessel, mL].
const STRENGTHS = [
  ["Light", "2.7"], ["Mid-strength", "3.5"], ["Heavy", "4.8"],
  ["White Wine", "11.5"], ["Champagne", "12.5"], ["Red Wine", "13"], ["Port", "17.5"],
  ["Aperitif", "22"], ["Spirit", "37"], ["Top Shelf Spirit", "40"], ["Liquer", "45"], ["Overproof Spirit", "50"],
  ["Spirit + Mix", "5"], ["Spirit + Mix", "8"],
]
const VESSELS = [
  ["Glass", "200"], ["Pot", "285"], ["Small Stubbie", "250"], ["Stubbie", "330"], ["Stubbie", "375"],
  ["Can", "375"], ["Schooner", "425"], ["British Pint Glass", "568"], ["Port Glass", "60"],
  ["Small Wine Glass", "100"], ["Wine Glass", "150"], ["Large Wine Glass", "190"], ["Mini Bottle", "190"],
  ["Half Wine Bottle", "375"], ["Wine Bottle", "750"], ["Half Nip", "15"], ["Full Nip", "30"],
  ["Double", "60"], ["Small Bottle", "275"], ["Bottle", "330"], ["Small Can", "300"],
]

// Small seeded generator so the fixture is reproducible.
let seed = 0x5eed
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 2 ** 32
}
const between = (lo, hi) => lo + rand() * (hi - lo)
const int = (lo, hi) => Math.floor(between(lo, hi + 1))
const pick = (list) => list[int(0, list.length - 1)]
const maybeDecimal = (value, chance = 0.3) =>
  rand() < chance ? (value + rand()).toFixed(int(1, 2)) : String(value)

function makeCase(i) {
  // Every 40th case leaves out a detail, to cover the "fill in your details" path.
  const missing = i % 40 === 0 ? pick(["age", "height", "weight"]) : null
  const drinks = []
  // Most cases are a realistic night out; some go big to cover the top tiers.
  const big = rand() < 0.15
  const drinkCount = i % 25 === 0 ? 0 : int(1, big ? 5 : 3)
  for (let d = 0; d < drinkCount; d++) {
    if (rand() < 0.8) {
      const [name, abv] = pick(STRENGTHS)
      const [vessel, volume] = pick(VESSELS)
      drinks.push({ qty: int(1, big ? 12 : 4), volume, abv, name, vessel })
    } else {
      drinks.push({
        qty: int(1, big ? 6 : 2),
        volume: maybeDecimal(int(10, big ? 1000 : 400), 0.4),
        abv: maybeDecimal(int(0, big ? 60 : 15), 0.5),
        name: "custom",
        vessel: "Vessel",
      })
    }
  }
  return {
    age: missing === "age" ? "" : maybeDecimal(int(15, 90), 0.1),
    sex: rand() < 0.5 ? "m" : "f",
    height: missing === "height" ? "" : maybeDecimal(int(140, 210)),
    weight: missing === "weight" ? "" : maybeDecimal(int(40, 160)),
    elapsedHours: String(int(0, rand() < 0.8 ? 4 : 14)),
    elapsedMinutes: String(int(0, 59)),
    drinks,
  }
}

const cases = Array.from({ length: COUNT }, (_, i) => makeCase(i))

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const page = await browser.newPage()
await page.goto("https://www.rupissed.com/", { waitUntil: "domcontentloaded" })
await page.waitForFunction(() => typeof window.rupCalculate === "function" && document.rupInput)

const outputs = await page.evaluate((cases) => {
  const form = document.rupInput
  const text = (selector) => document.querySelector(selector)?.textContent ?? ""
  return cases.map((c) => {
    form.rupInputAge.value = c.age
    form.rupSelGender.selectedIndex = c.sex === "m" ? 0 : 1
    form.rupInputHeight.value = c.height
    form.rupInputWeight.value = c.weight
    form.rupInputElapsedTime_hours.value = c.elapsedHours
    form.rupInputElapsedTime_mins.value = c.elapsedMinutes
    window.drinksEntered.length = 0
    for (const d of c.drinks) {
      window.drinksEntered.push({ ...d, description: "" })
    }
    window.rupCalculate()
    return {
      ingested: text(".result.ingested-alcohol .ingested"),
      standardDrinks: text(".result.ingested-alcohol .drinks"),
      remaining: text(".result.remaining-alcohol"),
      bloodAlcohol: text(".result.blood-alcohol"),
      bac: text(".result.blood-alcohol .bac"),
      status: text(".result.blood-alcohol .status"),
      time: text(".result.time-to-oh-five .time"),
      timeHidden: document.querySelector(".time-to-oh-five-row").classList.contains("is-zero"),
    }
  })
}, cases)

await browser.close()

// One case per line keeps the file small and its diffs readable.
const lines = cases.map((input, i) => JSON.stringify({ input, output: outputs[i] }))
writeFileSync(
  OUT,
  `{"source": "https://www.rupissed.com/ (blow.js?v=180116)",\n"capturedAt": ${JSON.stringify(new Date().toISOString())},\n"cases": [\n${lines.join(",\n")}\n]}\n`,
)
console.log(`Wrote ${cases.length} cases to ${OUT.pathname}`)
