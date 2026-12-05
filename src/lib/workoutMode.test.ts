import { describe, expect, it } from 'vitest'
import { EXERCISES, defaultMode } from '../data/exerciseLib'
import { bestByName, fmtSet, score, setFilled } from './workoutMode'

const lib = (id: string) => EXERCISES.find(e => e.id === id)!
describe('exercise modes', () => {
  it('picks the right logging type automatically', () => {
    expect(defaultMode(lib('Crunches'))).toBe('reps')
    expect(defaultMode(lib('Pushups'))).toBe('reps')
    expect(defaultMode(lib('Plank'))).toBe('time')
    expect(defaultMode(lib('Running_Treadmill'))).toBe('cardio')
    expect(defaultMode(lib('Barbell_Bench_Press_-_Medium_Grip'))).toBe('weight')
    expect(defaultMode(lib('Cable_Crunch'))).toBe('weight')
    expect(defaultMode({ name: 'Wall sit' })).toBe('time')
  })
  it('formats and scores sets per type', () => {
    expect(fmtSet({ kg: 0, reps: 25 }, 'reps')).toBe('25')
    expect(fmtSet({ kg: 10, reps: 8 }, 'reps')).toBe('8 +10kg')
    expect(fmtSet({ kg: 0, reps: 0, sec: 75 }, 'time')).toBe('1:15')
    expect(fmtSet({ kg: 0, reps: 0, sec: 1200, km: 3.1 }, 'cardio')).toBe('20 min · 3.1 km')
    expect(setFilled({ kg: 0, reps: 0, sec: 40 }, 'time')).toBe(true)
    expect(setFilled({ kg: 0, reps: 0 }, 'time')).toBe(false)
    expect(score({ kg: 0, reps: 0, sec: 60 }, 'time')).toBe(60)
  })
  it('best values per exercise follow its own type', () => {
    const b = bestByName([{ id: 'w', date: '2026-12-01', createdAt: 1, exercises: [
      { name: 'Plank', mode: 'time', sets: [{ kg: 0, reps: 0, sec: 45 }, { kg: 0, reps: 0, sec: 75 }] },
      { name: 'Crunches', mode: 'reps', sets: [{ kg: 0, reps: 25 }, { kg: 0, reps: 28 }] },
    ] }])
    expect(b.get('plank')).toBe(75)
    expect(b.get('crunches')).toBe(28)
  })
})
describe('abs equipment', () => {
  it('ab roller / parallel-bar raises are reps, cable crunch stays weighted', () => {
    expect(defaultMode(lib('Ab_Roller'))).toBe('reps')
    expect(defaultMode(lib('Cable_Crunch'))).toBe('weight')
    expect(EXERCISES.filter(e => e.id === 'Bicycling').map(e => e.muscle)).toEqual(['cardio'])
  })
})
