import { formatDuration, type BacResult } from "./bac"
import { inMeasure, limitText, type Measure } from "./measure"
import { clockInWords, formatClockAfter } from "./time"
import { EMPTY_COPY, INCOMPLETE_COPY, TIERS } from "./tiers"

export interface AnswerProps {
  result: BacResult
  hasDrinks: boolean
  /** Whether the profile has enough to work out a BAC. */
  profileReady: boolean
  /** Minutes after midnight that "now" is, for the clock times. */
  nowMinutesOfDay: number
  /** Blood or breath, for the limit and the words. */
  measure: Measure
}

/** Capitalised, with a full stop unless it already ends in one. */
export const sentence = (text: string) =>
  `${text.charAt(0).toUpperCase()}${text.slice(1)}${/[.?!]$/.test(text) ? "" : "."}`

/** What to say about a result: the headline, its detail and the tier. */
export function readAnswer({ result, hasDrinks, profileReady, nowMinutesOfDay, measure }: AnswerProps) {
  const { bac, tier, minutesToLimit } = result
  const showNumbers = profileReady && hasDrinks && bac !== null
  // Details come first: without them there's no BAC, drinks or not.
  const blood = !profileReady || (hasDrinks && bac === null) ? INCOMPLETE_COPY : !hasDrinks ? EMPTY_COPY : TIERS[tier!]
  const copy = { ...blood, label: inMeasure(blood.label, measure), title: inMeasure(blood.title, measure), line: inMeasure(blood.line, measure) }
  const severe = showNumbers && (tier === "stupor" || tier === "deadly")
  const wait = showNumbers ? minutesToLimit! : 0

  // The answer, as a sentence: when you can drive, in the words you'd say it.
  // In danger, the warning leads and the drive time comes second.
  const waitLine = `Under ${limitText(measure)} in ${formatDuration(wait)}, at ${formatClockAfter(nowMinutesOfDay, wait)}.`
  let headline: string
  let detail: string
  if (!showNumbers || severe) {
    headline = copy.title
    detail = copy.line
  } else if (wait > 0) {
    const spoken = clockInWords(nowMinutesOfDay + wait)
    headline = `Drive from ${spoken.exact ? "" : "about "}${spoken.words}`
    detail = waitLine
  } else if (bac! > 0) {
    headline = `Under ${limitText(measure)} now`
    detail = "By this estimate you're under the limit. If you feel it at all, you're not fine to drive."
  } else {
    headline = "All clear"
    detail = "No alcohol left by this estimate. Still feeling it? Then wait."
  }
  return { showNumbers, copy, severe, wait, waitLine, headline: sentence(headline), detail }
}
