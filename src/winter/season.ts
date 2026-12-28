import { parseKey } from '../lib/time'

/** First line of the home greeting: Christmas in December, New Year for the first week of January, then the usual one. */
export function seasonGreeting(d: Date, usual: string) {
  if (d.getMonth() === 11) return 'Merry Christmas,'
  if (d.getMonth() === 0 && d.getDate() <= 7) return 'Happy New Year,'
  return `${usual},`
}

export function countdown(d: Date) {
  const y = d.getFullYear(), day = new Date(y, d.getMonth(), d.getDate())
  const left = (m: number, dd: number) => Math.round((new Date(y, m, dd).getTime() - day.getTime()) / 864e5)
  const c = left(11, 25)
  if (c === 0) return 'Merry Christmas'
  if (c < 0) return `${left(12, 1)} day${left(12, 1) === 1 ? '' : 's'} to ${y + 1}`
  return `${c} day${c === 1 ? '' : 's'} to Christmas`
}

const FEAST: Record<string, string> = { '12-24': 'Christmas Eve', '12-25': 'Christmas Day', '12-26': 'Boxing Day', '12-31': "New Year's Eve", '01-01': "New Year's Day" }
export const feastOn = (key: string) => FEAST[key.slice(5)]
export const inChristmasWeek = (key: string) => { const d = parseKey(key); return d.getMonth() === 11 && d.getDate() >= 24 }

/** What the snowman wears is earned: a scarf after 3 finished blocks, a Santa hat after 7. */
export const SCARF_AT = 3, HAT_AT = 7
export const outfit = (done: number): 0 | 1 | 2 => (done >= HAT_AT ? 2 : done >= SCARF_AT ? 1 : 0)
