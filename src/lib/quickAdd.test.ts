import { describe, expect, it } from 'vitest'
import { parseQuickAdd } from './quickAdd'
import { countdown, outfit, seasonGreeting } from '../winter/season'

const now = new Date(2026, 11, 28, 14, 20)
describe('quick add', () => {
  it('reads a time and keeps the rest as the title', () =>
    expect(parseQuickAdd('Call the café 4pm', now)).toEqual({ title: 'Call the café', category: 'Business', date: '2026-12-28', start: '16:00', end: '16:30' }))
  it('reads 24-hour times', () => expect(parseQuickAdd('pay rent 18:45', now)).toMatchObject({ title: 'Pay rent', start: '18:45', date: '2026-12-28' }))
  it('moves a passed time to tomorrow', () => expect(parseQuickAdd('gym at 7am', now)).toMatchObject({ start: '07:00', date: '2026-12-29', category: 'Fitness' }))
  it('takes the next coming hour for a bare number', () => expect(parseQuickAdd('meet Ravi at 5', now)).toMatchObject({ start: '17:00', date: '2026-12-28', title: 'Meet Ravi' }))
  it('understands tomorrow', () => expect(parseQuickAdd('Study maths tomorrow 6:15', now)).toMatchObject({ start: '06:15', date: '2026-12-29', title: 'Study maths' }))
  it('defaults to the next full hour', () => expect(parseQuickAdd('Water plants', now)).toMatchObject({ start: '15:00', title: 'Water plants' }))
  it('rolls past midnight into tomorrow morning', () => expect(parseQuickAdd('Plan', new Date(2026, 11, 28, 23, 10))).toMatchObject({ start: '09:00', date: '2026-12-29' }))
  it('does not treat a plain number as a time', () => expect(parseQuickAdd('Read 20 pages', now)).toMatchObject({ title: 'Read 20 pages', start: '15:00' }))
  it('rejects impossible times', () => { expect(parseQuickAdd('x 25:10', now)).toBeNull(); expect(parseQuickAdd('x 14pm', now)).toBeNull() })
})
describe('season', () => {
  it('greets by date', () => {
    expect(seasonGreeting(now, 'Good afternoon')).toBe('Merry Christmas,')
    expect(seasonGreeting(new Date(2027, 0, 3), 'x')).toBe('Happy New Year,')
    expect(seasonGreeting(new Date(2027, 1, 3), 'Good morning')).toBe('Good morning,')
  })
  it('counts down', () => {
    expect(countdown(now)).toBe('4 days to 2027')
    expect(countdown(new Date(2026, 11, 24))).toBe('1 day to Christmas')
    expect(countdown(new Date(2026, 11, 25))).toBe('Merry Christmas')
  })
  it('dresses the snowman', () => expect([0, 3, 7].map(outfit)).toEqual([0, 1, 2]))
})
