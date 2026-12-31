import { describe, expect, it } from 'vitest'
import { initialData } from '../store/useStore'
import { biggestLever, dayBands, dayScore, gemFor, monthGems, projections, weekStory } from './lifeplus'

const D = '2026-11-30' // Monday
const base = () => ({ ...initialData(), healthProfile: { goal: 'lean-bulk' as const, sleepGoalMin: 450, weightKg: 65, heightCm: 175, age: 22 } })

describe('day orb', () => {
  it('empty day scores 0 and is a rough stone', () => {
    const d = base()
    expect(dayScore(dayBands(d, D))).toBe(0)
    expect(gemFor(d, D).tier).toBe('dull')
  })
  it('a strong day becomes a radiant gem', () => {
    const d = base()
    d.workouts = [{ id: 'w', date: D, exercises: [], createdAt: 1 }]
    d.completions = { [`${D}:study`]: { id: '', date: D, blockId: 'study', title: '', category: 'Education', status: 'done', at: 1, scheduledStart: '06:15' }, [`${D}:assignments`]: { id: '', date: D, blockId: 'assignments', title: '', category: 'Education', status: 'done', at: 1, scheduledStart: '18:15' } }
    d.meals = [{ id: 'm', date: D, at: 1, title: 'x', items: [], kcal: 3000, protein: 140, carbs: 0, fat: 0, source: 'manual' }]
    d.sales = { [D]: { date: D, calls: 100, dms: 20, interested: 0, meetings: 0, proposals: 0, won: 0 } }
    d.sleeps = [{ id: 's', date: D, sleepStart: 0, wake: 0, asleepMin: 450, wakeUps: 0, score: 90, source: 'manual' } as never]
    d.focusSessions = [{ id: 'f', date: D, startedAt: 0, endedAt: 0, plannedMinutes: 200, actualMinutes: 200, label: '', category: 'Development', completed: true } as never]
    const g = gemFor(d, D)
    expect(g.score).toBeGreaterThanOrEqual(85)
    expect(g.tier).toBe('radiant')
    expect(g.full).toBeGreaterThanOrEqual(5)
  })
  it('weekend has no business band unless you reached out', () => {
    const b = dayBands(base(), '2026-11-29').find(x => x.key === 'business')!
    expect(b.applies).toBe(false)
  })
  it('month grid: future days are null', () => {
    const g = monthGems(base(), '2026-11', D)
    expect(g).toHaveLength(30)
    expect(monthGems(base(), '2026-12', D).every(x => x === null)).toBe(true)
  })
})

describe('future you', () => {
  it('weight projection from trend + what-if kcal', () => {
    const d = base()
    d.weights = [0, 7, 14, 21].map((k, i) => ({ id: `w${i}`, date: ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23'][i], kg: 64 + k * 0.03 }))
    d.targets2 = { ...d.targets2, goalWeight: 70 }
    const w = projections(d, D).find(p => p.key === 'weight')!
    expect(w.ready).toBe(true)
    const a = parseFloat(w.headline(0).value), b = parseFloat(w.headline(300).value)
    expect(b).toBeGreaterThan(a)
    expect(w.headline(300).sub).toMatch(/goal in \d+ wks/)
  })
  it('asks for data when there is none', () => {
    const ps = projections(base(), D)
    expect(ps.every(p => !p.ready && p.need)).toBe(true)
    expect(biggestLever(ps)).toMatch(/Log/)
  })
})

describe('weekly story', () => {
  it('summarises the week', () => {
    const d = base()
    d.focusSessions = [{ id: 'f', date: '2026-11-25', startedAt: 0, endedAt: 0, plannedMinutes: 120, actualMinutes: 120, label: '', category: 'Development', completed: true } as never]
    d.sales = { '2026-11-26': { date: '2026-11-26', calls: 25, dms: 10, interested: 0, meetings: 0, proposals: 0, won: 0 } }
    const s = weekStory(d, '2026-11-29', D)
    expect(s.days).toHaveLength(7)
    expect(s.focus).toBe(120)
    expect(s.calls + s.dms).toBe(35)
    expect(s.gems).toHaveLength(7)
    expect(s.nextFocus.length).toBeGreaterThan(10)
  })
})
