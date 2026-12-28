import type { Category } from './types'
import { addDays, dateKey, fromMin } from './time'

const GUESS: [RegExp, Category][] = [
  [/\b(call|client|meeting|lead|proposal|invoice|outreach|follow.?up|demo)\b/i, 'Business'],
  [/\b(gym|run|walk|workout|cardio|stretch|yoga)\b/i, 'Fitness'],
  [/\b(study|exam|maths?|economics|english|chapter|assignment|revise|revision|nios)\b/i, 'Education'],
  [/\b(code|deploy|build|fix|bug|website|app)\b/i, 'Development'],
  [/\b(read|book)\b/i, 'Reading'],
  [/\b(trade|trading|chart|nifty)\b/i, 'Trading'],
  [/\b(edit|reel|shoot|video|post|record)\b/i, 'Content'],
  [/\b(research)\b/i, 'Research'],
]

export interface QuickBlock { title: string; category: Category; date: string; start: string; end?: string }

/** "Call the café 4pm" → a 30-minute block. A time that has already passed today goes to tomorrow. Returns null for an impossible time. */
export function parseQuickAdd(text: string, now = new Date()): QuickBlock | null {
  const nowM = now.getHours() * 60 + now.getMinutes()
  let rest = text, date = dateKey(now), start: number | null = null
  const tmr = rest.match(/\b(tomorrow|tmrw)\b/i)
  if (tmr) { rest = rest.replace(tmr[0], ''); date = addDays(date, 1) }
  const m = rest.match(/\b(?:at\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\b/i) ?? rest.match(/\b(?:at\s+)?(\d{1,2}):(\d{2})\b/) ?? rest.match(/\bat\s+(\d{1,2})\b/i)
  if (m) {
    let h = Number(m[1]); const min = Number(m[2] ?? 0), ap = m[3]?.toLowerCase()
    if (h > 23 || min > 59 || (ap && (h > 12 || h === 0))) return null
    if (ap === 'pm' && h < 12) h += 12
    if (ap === 'am' && h === 12) h = 0
    start = h * 60 + min
    // "at 5" with no am/pm: take the next one that is still ahead.
    if (!ap && !m[2] && h < 12 && (tmr ? h < 6 : start <= nowM)) start += 720
    rest = rest.replace(m[0], '')
  }
  if (start === null) start = tmr ? 9 * 60 : Math.floor(nowM / 60) * 60 + 60
  if (start >= 1440) { start = 9 * 60; date = addDays(date, 1) } else if (!tmr && start <= nowM) date = addDays(date, 1)
  const t = rest.replace(/\s+/g, ' ').trim()
  const title = t ? t[0].toUpperCase() + t.slice(1) : 'New block'
  return { title, category: GUESS.find(([r]) => r.test(text))?.[1] ?? 'Personal', date, start: fromMin(start), end: start + 30 < 1440 ? fromMin(start + 30) : undefined }
}
