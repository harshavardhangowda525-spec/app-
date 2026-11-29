import { describe, expect, it } from 'vitest'
import { initialData, defaultNotifyPrefs } from '../store/useStore'
import { buildNotices } from './push'

describe('push notice planner', () => {
  const base = () => ({ ...initialData(), healthProfile: { goal: 'lean-bulk' as const, sleepGoalMin: 450, weightKg: 65, heightCm: 175, age: 22 } })
  it('plans block starts + late nudges in the next 36 h and skips quiet hours', () => {
    const n = buildNotices(base(), new Date('2026-11-30T08:00:00+05:30'))
    expect(n.some(x => x.title === '▶ Deep development work starts now')).toBe(true)
    expect(n.some(x => x.title.startsWith('⏱ Deep development work'))).toBe(true)
    // nothing between 22:30 and 05:00
    for (const x of n) { const h = new Date(x.at).getHours(); expect(h >= 5 && (h < 22 || (h === 22 && new Date(x.at).getMinutes() < 30))).toBe(true) }
    expect(n.every(x => x.at > Date.parse('2026-11-30T08:00:00+05:30'))).toBe(true)
  })
  it('honours switches and adds the 7 PM fuel nudge when short', () => {
    const d = base()
    const off = buildNotices({ ...d, notifyPrefs: { ...defaultNotifyPrefs(), blockStart: false, late: false } }, new Date('2026-11-30T08:00:00+05:30'))
    expect(off.some(x => x.title.includes('starts now'))).toBe(false)
    expect(off.some(x => x.title.startsWith('🍽'))).toBe(true)
  })
  it('no late nudge for a block already started', () => {
    const d = { ...base(), blockStarts: { '2026-11-30:dev': Date.now() } }
    const n = buildNotices(d, new Date('2026-11-30T09:00:00+05:30'))
    expect(n.some(x => x.id.startsWith('l:2026-11-30:dev'))).toBe(false)
  })
})
