/** "HH:MM" (24-hour, from an <input type="time">) to minutes after midnight. */
export function parseClock(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(value)
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return null
  return hours * 60 + minutes
}

export function toClock(minutesOfDay: number): string {
  const m = ((Math.round(minutesOfDay) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
}

const uses24Hour = (() => {
  try {
    const cycle = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hourCycle
    return cycle === "h23" || cycle === "h24"
  } catch {
    return false
  }
})()

export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes()
}

/**
 * The time of day `offsetMinutes` after `fromMinutesOfDay`, in the reader's
 * locale ("1:45 am" or "01:45"). Adds "tomorrow" or "in N days" once the
 * wait is long enough for that to matter.
 */
export function formatClockAfter(fromMinutesOfDay: number, offsetMinutes: number): string {
  const total = fromMinutesOfDay + offsetMinutes
  const days = Math.floor(total / 1440)
  const date = new Date(2000, 0, 1, 0, 0, 0)
  date.setMinutes(((total % 1440) + 1440) % 1440)
  const time = date.toLocaleTimeString(undefined, { hour: uses24Hour ? "2-digit" : "numeric", minute: "2-digit" })
  if (offsetMinutes < 18 * 60 || days < 1) return time
  return days === 1 ? `${time} tomorrow` : `${time} in ${days} days`
}

/** Short clock label for chart ticks: "10 pm" or "22:00", following the reader's locale. */
export function formatTick(minutesOfDay: number): string {
  const date = new Date(2000, 0, 1, 0, 0, 0)
  date.setMinutes(((Math.round(minutesOfDay) % 1440) + 1440) % 1440)
  return uses24Hour
    ? date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleTimeString(undefined, { hour: "numeric", minute: date.getMinutes() ? "2-digit" : undefined })
}
