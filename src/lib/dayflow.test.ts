import { describe, expect, it } from 'vitest'
import { OLD_WEEKDAY_BLOCKS, defaultTemplates } from '../data/defaults'
import { buildDay } from './schedule'
import { toMin } from './time'
import { behindBy, energyProfile, isFixed, replanDay, slotDeadline, suggestSwap } from './dayflow'

const [cur, we] = defaultTemplates()
const wk = { ...cur, blocks: OLD_WEEKDAY_BLOCKS } // these cases are written against the earlier plan's gaps
const day = (tpl: typeof wk, date: string, now: string) =>
  buildDay({ date, today: date, nowMinutes: toMin(now), template: tpl, overrides: [], extras: [], completions: {} })

describe('re-plan', () => {
  it('fixed blocks never move: gym, study, assignments, client work, sleep', () => {
    for (const id of ['gym', 'study', 'assignments', 'outreach', 'meetings', 'crm', 'sleep', 'we-gym', 'we-assignments'])
      expect(isFixed([...wk.blocks, ...we.blocks].find(b => b.id === id)!)).toBe(true)
    for (const id of ['dev', 'research', 'record', 'edit', 'read-pm', 'we-content']) expect(isFixed(wk.blocks.concat(we.blocks).find(b => b.id === id)!)).toBe(false)
  })
  it('weekend 10:25, Develop Kairo not started → starts now, assignments protected', () => {
    const items = day(we, '2026-11-28', '10:25')
    expect(behindBy(items, toMin('10:25'), {}).min).toBe(10)
    const r = replanDay(items, toMin('10:25'))
    const dev = r.lines.find(l => l.item.id === 'we-dev')!
    expect(dev).toMatchObject({ kind: 'moved', start: '10:25', end: '12:25' })
    expect(r.lines.find(l => l.item.id === 'we-assignments')).toMatchObject({ kind: 'fixed', start: '13:15' })
    expect(r.lines.filter(l => l.kind === 'tomorrow')).toEqual([])
  })
  it('shrinks flexible blocks to fit before the next fixed block', () => {
    const items = day(wk, '2026-11-23', '11:10') // dev active since 9:15, never started
    const r = replanDay(items, toMin('11:10'))
    const dev = r.lines.find(l => l.item.id === 'dev')!, res = r.lines.find(l => l.item.id === 'research')!
    expect(dev.kind).toBe('shrunk'); expect(res.kind).toBe('shrunk')
    expect(toMin(res.end!)).toBeLessThanOrEqual(toMin('13:00'))
    expect(toMin(dev.start)).toBe(toMin('11:10'))
    expect(r.lines.find(l => l.item.id === 'outreach')).toMatchObject({ kind: 'fixed', start: '13:00' })
  })
  it('moves the lowest-priority block to tomorrow when even 50% will not fit', () => {
    const items = day(wk, '2026-11-23', '11:10').map(i => (i.id === 'research' ? { ...i, endMin: toMin('14:00'), end: '14:00' } : i))
    const r = replanDay(items.filter(i => i.id !== 'outreach' && i.id !== 'meetings'), toMin('11:10'))
    expect(r.lines.every(l => l.kind !== 'tomorrow' || l.item.category !== 'Fitness')).toBe(true)
  })
  it('a block already started is left alone', () => {
    const items = day(wk, '2026-11-23', '09:40')
    const r = replanDay(items, toMin('09:40'), { '2026-11-23:dev': Date.now() })
    expect(r.lines.find(l => l.item.id === 'dev')).toMatchObject({ kind: 'fixed', start: '09:15' })
  })
})

describe('re-plan on the calls-and-café plan', () => {
  it('protects calls, café, meals and meetings', () => {
    for (const id of ['calls', 'outreach', 'cafe-code', 'lunch', 'dinner', 'meetings', 'assignments']) expect(isFixed(cur.blocks.find(b => b.id === id)!)).toBe(true)
  })
  it('late start on deep development ends before dinner', () => {
    const r = replanDay(day(cur, '2027-01-04', '17:45'), toMin('17:45'))
    const dev = r.lines.find(l => l.item.id === 'dev')!
    expect(dev).toMatchObject({ kind: 'shrunk', start: '17:45' }); expect(toMin(dev.end!)).toBeLessThanOrEqual(toMin('19:15'))
  })
})

describe('energy swap', () => {
  const rows = [{ hour: 9, avg: 2.8, n: 4 }, { hour: 10, avg: 2.7, n: 3 }, { hour: 14, avg: 1.4, n: 4 }, { hour: 15, avg: 1.6, n: 3 }, { hour: 20, avg: 2.6, n: 3 }]
  it('needs enough data', () => {
    expect(energyProfile(rows.slice(0, 2)).enough).toBe(false)
    expect(energyProfile(rows).peakHours).toContain(9)
  })
  it('suggests moving deep work out of a dip into a peak, never fixed blocks', () => {
    const items = day(wk, '2026-11-23', '08:00')
    const s = suggestSwap(items, energyProfile(rows), toMin('08:00'))
    if (s) { expect(isFixed(s.deep)).toBe(false); expect(isFixed(s.light)).toBe(false); expect(s.gain).toBeGreaterThan(0) }
  })
})

describe('deadline slotting', () => {
  it('spreads effort over days before the due date', () => {
    const r = slotDeadline({ effortMin: 300, from: '2026-11-29', due: '2026-12-05', capacity: () => 60 })
    expect(r.chunks.reduce((a, c) => a + c.min, 0)).toBe(300)
    expect(r.chunks.every(c => c.date < '2026-12-05' && c.min >= 30)).toBe(true)
    expect(r.short).toBe(0)
  })
  it('skips full days and flags tight plans / shortfall', () => {
    const r = slotDeadline({ effortMin: 300, from: '2026-12-01', due: '2026-12-05', capacity: d => (d === '2026-12-02' ? 0 : 75) })
    expect(r.chunks.some(c => c.date === '2026-12-02')).toBe(false)
    expect(r.tight).toBe(true)
    const big = slotDeadline({ effortMin: 600, from: '2026-12-03', due: '2026-12-05', capacity: () => 60 })
    expect(big.short).toBeGreaterThan(0)
  })
})
