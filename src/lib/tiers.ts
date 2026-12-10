import type { Tier } from "./bac"

export interface TierCopy {
  /** Short badge label. */
  label: string
  /** The headline. */
  title: string
  /** One line of colour underneath. */
  line: string
  /** CSS colour for the tier. */
  color: string
}

/** The original's nine status bands, each with new words. */
export const TIERS: Record<Tier, TierCopy> = {
  sober: {
    label: "Sober",
    title: "Sober as a judge",
    line: "It's all burned off. Nice work, liver.",
    color: "var(--tier-sober)",
  },
  mellow: {
    label: "Barely buzzed",
    title: "Not even mellow",
    line: "A faint glow. Nothing to write home about.",
    color: "var(--tier-mellow)",
  },
  lastCall: {
    label: "Last call",
    title: "Last call, driver",
    line: "Under 0.05% but close. If you're driving, switch to water now.",
    color: "var(--tier-lastCall)",
  },
  wait: {
    label: "Over 0.05%",
    title: "Hold your horses",
    line: "You're over the limit. Give it time before you get behind the wheel.",
    color: "var(--tier-wait)",
  },
  taxi: {
    label: "Taxi time",
    title: "Book a cab",
    line: "Keys away, phone out. Someone else is driving you home.",
    color: "var(--tier-taxi)",
  },
  sloppy: {
    label: "Sloppy",
    title: "Typo central",
    line: "Did that take you three goes to type? Thought so.",
    color: "var(--tier-sloppy)",
  },
  blurry: {
    label: "Blurry",
    title: "Seeing double",
    line: "This screen is probably a bit fuzzy right now. Drink some water.",
    color: "var(--tier-blurry)",
  },
  stupor: {
    label: "Danger",
    title: "Lights-out territory",
    line: "A BAC like this can knock you out. Stop drinking and stay with friends.",
    color: "var(--tier-stupor)",
  },
  deadly: {
    label: "Emergency",
    title: "This can kill",
    line: "A BAC this high can be fatal. If this is real, call emergency services now.",
    color: "var(--tier-deadly)",
  },
}

export const EMPTY_COPY: TierCopy = {
  label: "Empty glass",
  title: "Nothing poured yet",
  line: "Add what you've had and the countdown starts here.",
  color: "var(--tier-sober)",
}

export const INCOMPLETE_COPY: TierCopy = {
  label: "Need details",
  title: "Who's drinking?",
  line: "Add your age, height and weight so we can work out your BAC.",
  color: "var(--muted-foreground)",
}
