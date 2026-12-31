import { describe, expect, it } from 'vitest'
import { WEEKDAY_BLOCKS, WEEKEND_BLOCKS, defaultTemplates } from '../data/defaults'
import { buildDay, conflictsWith, dayStats, detectConflicts, focusInstance, templateFor } from './schedule'
import { advance, afterAction, firstDue, nextOccurrence } from './recurrence'
import { addMonths, toMin } from './time'
import type { ActivityCompletion, Reminder } from './types'

const tpl = defaultTemplates()[0]
const DAY = '2026-11-23' // Monday
const day = (nowHHMM: string, completions: Record<string, ActivityCompletion> = {}, graceMin = 0) =>
  buildDay({ date: DAY, today: DAY, nowMinutes: toMin(nowHHMM), template: tpl, overrides: [], extras: [], completions, graceMin })

describe('timetable', () => {
  it('weekdays: calls after breakfast, café, then theory, study and deep development in the evening', () => {
    expect(WEEKDAY_BLOCKS.map(b => `${b.start} ${b.id}`)).toEqual(['05:00 wake', '05:15 read-am', '06:00 manifest-am', '06:15 study', '07:15 trade-practice', '07:45 gym', '08:45 bath', '09:15 calls', '12:15 lunch', '12:50 outreach', '13:50 cafe-code', '14:50 home', '15:00 fundamentals', '16:00 assignments', '17:15 dev', '19:15 dinner', '19:45 meetings', '20:45 research', '21:15 journal', '21:30 manifest-night', '21:45 sleep'])
    const len = (id: string) => { const b = WEEKDAY_BLOCKS.find(x => x.id === id)!; return toMin(b.end!) - toMin(b.start) }
    expect(['calls', 'outreach', 'cafe-code', 'fundamentals', 'assignments', 'dev', 'meetings'].map(len)).toEqual([180, 60, 60, 60, 60, 120, 60])
    expect(WEEKDAY_BLOCKS.some(b => b.category === 'Development' && toMin(b.start) < 13 * 60)).toBe(false)
  })
  it('default timetables have no conflicts', () => {
    expect(detectConflicts(WEEKDAY_BLOCKS)).toEqual([])
    expect(detectConflicts(WEEKEND_BLOCKS)).toEqual([])
  })
  it('weekend: mandatory 1h gym, both books, content + editing, no NIOS/trading/outreach', () => {
    const gym = WEEKEND_BLOCKS.find(b => b.category === 'Fitness')!
    expect(toMin(gym.end!) - toMin(gym.start)).toBe(60)
    const titles = WEEKEND_BLOCKS.map(b => b.title).join('|')
    for (const t of ['The Lean Startup', 'The Psychology of Money', 'Content creation', 'Video editing', 'Assignments', 'Weekly analytics review', 'Weekly reset', 'Research', 'Develop Kairo'])
      expect(titles).toContain(t)
    expect(WEEKEND_BLOCKS.some(b => ['study', 'trade-practice', 'outreach', 'crm'].includes(b.id))).toBe(false)
    expect(defaultTemplates()[1].blocks.map(b => b.id)).toEqual(WEEKEND_BLOCKS.map(b => b.id))
  })
})

describe('live schedule engine', () => {
  it('identifies the current activity by device time', () => {
    const items = day('17:33')
    expect(items.find(i => i.status === 'active')?.id).toBe('dev')
    expect(focusInstance(items)?.id).toBe('dev')
  })
  it('never auto-completes: past unmarked tasks become overdue, not done', () => {
    const items = day('17:33')
    expect(items.find(i => i.id === 'gym')?.status).toBe('overdue')
    expect(items.filter(i => i.status === 'done')).toHaveLength(0)
  })
  it('suggests the next activity during free time', () => {
    const items = day('17:05')
    expect(items.find(i => i.status === 'active')).toBeUndefined()
    expect(focusInstance(items)?.id).toBe('dev')
  })
  it('completion % = done / eligible; skipped never counts as completed', () => {
    const c = (id: string, status: ActivityCompletion['status']): ActivityCompletion =>
      ({ id: `${DAY}:${id}`, date: DAY, blockId: id, title: id, category: 'Personal', status, at: 0, scheduledStart: '05:00' })
    const items = day('12:00', { [`${DAY}:wake`]: c('wake', 'done'), [`${DAY}:read-am`]: c('read-am', 'skipped'), [`${DAY}:gym`]: c('gym', 'moved') })
    const s = dayStats(items)
    expect(s.done).toBe(1)
    expect(s.skipped).toBe(1)
    expect(s.eligible).toBe(20) // moved item excluded
    expect(s.pct).toBe(Math.round((1 / 20) * 100))
  })
  it('per-day overrides reschedule without touching the template', () => {
    const items = buildDay({ date: DAY, today: DAY, nowMinutes: toMin('09:00'), template: tpl, overrides: [{ id: 'o', date: DAY, blockId: 'research', start: '17:00', end: '17:15', createdAt: 0 }], extras: [], completions: {} })
    expect(items.find(i => i.id === 'research')).toMatchObject({ start: '17:00', rescheduled: true })
    expect(tpl.blocks.find(b => b.id === 'research')!.start).toBe('20:45')
  })
  it('detects overlaps instead of overwriting', () => {
    const hits = conflictsWith({ id: 'x', start: '17:30', end: '18:00' }, WEEKDAY_BLOCKS)
    expect(hits.map(h => h.id)).toEqual(['dev'])
    expect(conflictsWith({ id: 'x', start: '17:00', end: '17:15' }, WEEKDAY_BLOCKS)).toEqual([])
  })
  it('uses weekend template on weekend days', () => {
    expect(templateFor('2026-11-22', defaultTemplates(), [0, 6]).kind).toBe('weekend')
    expect(templateFor(DAY, defaultTemplates(), [0, 6]).kind).toBe('weekday')
  })
})

describe('recurrence engine', () => {
  const rem = (rule: Reminder['rule'], startDate: string, nextDue: string): Reminder =>
    ({ id: 'r', title: 't', rule, time: '09:00', startDate, nextDue, active: true, notify: true, history: [], createdAt: 0 })
  it('every 3 days from a start date', () => {
    expect(nextOccurrence({ type: 'everyNDays', n: 3 }, '2026-11-01', '2026-11-05')).toBe('2026-11-07')
    expect(advance({ type: 'everyNDays', n: 3 }, '2026-11-01', '2026-11-04')).toBe('2026-11-07')
  })
  it('first due for interval reminders is N days after the date last done', () => {
    expect(firstDue({ type: 'everyNDays', n: 3 }, '2026-11-21', '2026-11-21')).toBe('2026-11-24')
    expect(firstDue({ type: 'everyNDays', n: 3 }, '2026-11-10', '2026-11-21')).toBe('2026-11-22')
  })
  it('late completion resets an interval cycle from the completion date', () => {
    expect(afterAction(rem({ type: 'everyNDays', n: 3 }, '2026-11-01', '2026-11-04'), '2026-11-06')).toBe('2026-11-09')
  })
  it('weekly on chosen weekdays', () => {
    expect(nextOccurrence({ type: 'weekly', weekdays: [0] }, '2026-11-01', '2026-11-23')).toBe('2026-11-29')
  })
  it('every six months, clamping month ends', () => {
    expect(firstDue({ type: 'everyNMonths', n: 6 }, '2026-08-31', '2026-11-21')).toBe('2027-02-28')
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
  })
  it('monthly on a day', () => {
    expect(nextOccurrence({ type: 'monthly', day: 31 }, '2026-01-01', '2026-02-10')).toBe('2026-02-28')
  })
})
