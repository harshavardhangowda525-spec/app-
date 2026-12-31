import { OLD_WEEKDAY_BLOCKS, WEEKDAY_BLOCKS } from '../data/defaults'
import type { Data } from '../store/useStore'
import { nextOccurrence } from './recurrence'
import { parseKey } from './time'
import type { Targets2 } from './types'

/** First day of the calls-and-café weekday plan. */
export const PLAN2_FROM = '2026-12-31'
/** Same in both plans, so anything the user changed or ticked on these stays as it is. */
const SAME = OLD_WEEKDAY_BLOCKS.slice(0, 6).map(b => b.id)

/**
 * Move saved data to the new weekday plan, once. Earlier days keep their old timetable and calls target,
 * so past scores, gems and streaks do not change. Safe to run again: a template already on plan 2 is left alone.
 */
export function upgradePlan(data: Data): Data {
  const wk = data.templates.find(t => t.kind === 'weekday')
  if (!wk || (wk.plan ?? 1) >= 2) return data
  const known = new Set(OLD_WEEKDAY_BLOCKS.map(b => b.id)), mine = new Map(wk.blocks.map(b => [b.id, b]))
  const blocks = [
    ...WEEKDAY_BLOCKS.flatMap(b => (SAME.includes(b.id) ? (mine.has(b.id) ? [{ ...mine.get(b.id)! }] : []) : [{ ...b }])),
    ...wk.blocks.filter(b => !known.has(b.id)), // blocks the user added themselves
  ].sort((a, b) => a.start.localeCompare(b.start))
  const weekend = (d: string) => data.settings.weekendDays.includes(parseKey(d).getDay())
  const t2 = data.targets2
  return {
    ...data,
    templates: data.templates.map(t => (t !== wk ? t : { ...t, plan: 2, blocks, previous: [...(t.previous ?? []), { until: PLAN2_FROM, blocks: wk.blocks }], updatedAt: Date.now() })),
    // Time changes made to the old plan would drag new blocks back to old hours.
    overrides: data.overrides.filter(o => o.date < PLAN2_FROM || weekend(o.date) || SAME.includes(o.blockId) || !known.has(o.blockId)),
    targets2: { ...t2, outreachCalls: Math.max(100, t2.outreachCalls), callsBefore: { until: PLAN2_FROM, calls: t2.outreachCalls } },
    reminders: data.reminders.map(r => {
      if (r.id === 'rem-followups' && r.time === '16:55') return { ...r, time: '19:40', linkedBlockId: 'meetings' }
      if (r.id === 'rem-reading' && r.time === '19:55' && r.rule.type === 'daily') {
        const rule = { type: 'weekly' as const, weekdays: [0, 6] }
        return { ...r, time: '19:25', rule, linkedBlockId: 'we-read-money', nextDue: r.nextDue && nextOccurrence(rule, r.startDate ?? r.nextDue, r.nextDue > PLAN2_FROM ? r.nextDue : PLAN2_FROM) }
      }
      return r
    }),
  }
}

export const callsTarget = (t: Targets2, date: string) => (t.callsBefore && date < t.callsBefore.until ? t.callsBefore.calls : t.outreachCalls)
