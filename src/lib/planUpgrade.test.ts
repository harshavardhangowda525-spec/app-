import { describe, expect, it } from 'vitest'
import { OLD_WEEKDAY_BLOCKS, WEEKDAY_BLOCKS } from '../data/defaults'
import { initialData, type Data } from '../store/useStore'
import { statsFor } from './analytics'
import { dayBands, dayScore } from './lifeplus'
import { callsTarget, upgradePlan } from './planUpgrade'
import { templateFor } from './schedule'

const PAST = '2026-12-30', NOW = new Date('2026-12-31T08:50:00+05:30')
const done = (date: string, id: string) => ({ id: `${date}:${id}`, date, blockId: id, title: id, category: 'Personal' as const, status: 'done' as const, at: 1, scheduledStart: '05:00' })
const old = (): Data => {
  const d = initialData()
  const { plan: _p, ...wk } = d.templates[0]
  return {
    ...d, templates: [{ ...wk, blocks: OLD_WEEKDAY_BLOCKS.map(b => ({ ...b })) }, d.templates[1]],
    targets2: { ...d.targets2, outreachCalls: 30 },
    sales: { [PAST]: { date: PAST, calls: 30, dms: 20, interested: 0, meetings: 0, proposals: 0, won: 0 } },
    completions: Object.fromEntries([...['wake', 'gym', 'dev', 'record', 'edit', 'crm'].map(i => done(PAST, i)), done('2026-12-31', 'wake'), done('2026-12-31', 'study')].map(c => [c.id, c])),
  }
}

describe('moving to the calls-and-café plan', () => {
  it('leaves past days exactly as they were scored', () => {
    const a = old(), b = upgradePlan(a)
    expect(statsFor(b, PAST, NOW)).toEqual(statsFor(a, PAST, NOW))
    expect(dayScore(dayBands(b, PAST))).toBe(dayScore(dayBands(a, PAST)))
    expect(callsTarget(b.targets2, PAST)).toBe(30); expect(callsTarget(b.targets2, '2026-12-31')).toBe(100)
  })
  it('starts today and keeps what is already ticked', () => {
    const b = upgradePlan(old())
    expect(templateFor('2026-12-31', b.templates, [0, 6]).blocks.map(x => x.id)).toEqual(WEEKDAY_BLOCKS.map(x => x.id))
    expect(statsFor(b, '2026-12-31', NOW).stats.done).toBe(2)
    expect(b.completions).toEqual(old().completions)
  })
  it('keeps own morning edits and own blocks, drops stale time changes, leaves weekends alone', () => {
    const a = old()
    a.templates[0].blocks = a.templates[0].blocks.map(x => (x.id === 'gym' ? { ...x, start: '07:50' } : x)).concat({ id: 'mine', title: 'Own block', start: '17:00', end: '17:10', category: 'Other' })
    a.overrides = [{ id: '1', date: '2026-12-31', blockId: 'dev', start: '10:00', end: '12:00', createdAt: 0 }, { id: '2', date: PAST, blockId: 'dev', start: '10:00', createdAt: 0 }, { id: '3', date: '2027-01-02', blockId: 'journal', start: '20:00', createdAt: 0 }]
    const b = upgradePlan(a), wk = b.templates[0].blocks
    expect(wk.find(x => x.id === 'gym')!.start).toBe('07:50'); expect(wk.some(x => x.id === 'mine')).toBe(true)
    expect(b.overrides.map(o => o.id)).toEqual(['2', '3']); expect(b.templates[1]).toEqual(a.templates[1])
  })
  it('runs once', () => { const b = upgradePlan(old()); expect(upgradePlan(b)).toBe(b); expect(upgradePlan(initialData()).templates[0].previous).toBeUndefined() })
  it('moves reminders only if they were at the built-in time', () => {
    const a = old(); a.reminders = a.reminders.map(r => (r.id === 'rem-followups' ? { ...r, time: '16:55', linkedBlockId: 'crm' } : r.id === 'rem-reading' ? { ...r, time: '20:10', rule: { type: 'daily' as const } } : r))
    const r = upgradePlan(a).reminders
    expect(r.find(x => x.id === 'rem-followups')).toMatchObject({ time: '19:40', linkedBlockId: 'meetings' }); expect(r.find(x => x.id === 'rem-reading')!.time).toBe('20:10')
  })
})
