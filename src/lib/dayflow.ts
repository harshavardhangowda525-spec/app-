import type { ActivityInstance, Category, Deadline, DeadlineChunk, ScheduleBlock } from './types'
import { addDays, fromMin, toMin } from './time'

/* =====================================================================
 * 1 · Re-plan my day
 * Fixed blocks (gym, study, assignments, client work/calls) never move or shrink.
 * Flexible blocks keep their order inside the gap between fixed blocks; they
 * pack forward from now, shrink (to ≥ 50 %) when the gap is too small, and if
 * that still doesn't fit, the lowest-priority one moves to tomorrow.
 * ===================================================================== */

const FIXED_CATS: Category[] = ['Fitness', 'Education', 'Business', 'Recovery']
export const isFixed = (b: Pick<ScheduleBlock, 'category' | 'end' | 'id'>) =>
  !b.end || FIXED_CATS.includes(b.category) || /assign|gym|study|client|crm|outreach|meeting|cafe/i.test(b.id)

// Lower = dropped first.
const PRIORITY: Partial<Record<Category, number>> = {
  Content: 1, Reading: 2, Trading: 3, Mindset: 4, Research: 5, Reflection: 6, Personal: 7, Recovery: 8, Development: 9, Other: 3,
}

export interface ReplanLine {
  item: ActivityInstance
  kind: 'moved' | 'shrunk' | 'tomorrow' | 'fixed' | 'same'
  start: string
  end?: string
}
export interface ReplanResult { lines: ReplanLine[]; endsAt: string; changed: number }

const r5 = (m: number) => Math.ceil(m / 5) * 5

export function replanDay(items: ActivityInstance[], nowMinutes: number, started: Record<string, number> = {}): ReplanResult {
  const cursor0 = r5(nowMinutes)
  // What's still ahead: not closed, timed, and not already over.
  const open = items.filter(i => !i.completion && i.end && i.endMin > nowMinutes)
  const points = items.filter(i => !i.end && i.startMin >= nowMinutes)
  const fixed = open.filter(i => isFixed(i) || !!started[i.key]).concat(points).sort((a, b) => a.startMin - b.startMin)
  const flex = open.filter(i => !fixed.includes(i)).sort((a, b) => a.startMin - b.startMin)

  const dayEnd = Math.max(...items.filter(i => !i.end).map(i => i.startMin).filter(m => m >= 18 * 60), ...items.filter(i => i.end).map(i => i.endMin), 21 * 60 + 30)
  // Walls: [start,end) intervals flexible blocks can't overlap.
  const walls = fixed.map(f => ({ s: f.startMin, e: f.end ? f.endMin : f.startMin + 1 }))
  // Segments between walls (from now until the last point of the day).
  const segs: { s: number; e: number; blocks: ActivityInstance[] }[] = []
  let c = cursor0
  for (const w of walls) {
    if (w.e <= c) continue
    if (w.s > c) segs.push({ s: c, e: w.s, blocks: [] })
    c = Math.max(c, w.e)
  }
  if (dayEnd > c) segs.push({ s: c, e: dayEnd, blocks: [] })
  // Assign each flexible block to the segment containing its original start (late ones → first segment).
  for (const b of flex) {
    const seg = segs.find(sg => b.startMin < sg.e) ?? segs[segs.length - 1]
    if (seg) seg.blocks.push(b)
  }

  const lines: ReplanLine[] = []
  for (const sg of segs) {
    let blocks = [...sg.blocks]
    let durs = new Map(blocks.map(b => [b.key, b.endMin - b.startMin]))
    const avail = sg.e - sg.s
    // Drop lowest-priority blocks while even 50 % of everything can't fit.
    while (blocks.length && blocks.reduce((a, b) => a + Math.max(15, durs.get(b.key)! / 2), 0) > avail) {
      const victim = [...blocks].sort((a, b) => (PRIORITY[a.category] ?? 5) - (PRIORITY[b.category] ?? 5) || b.startMin - a.startMin)[0]
      blocks = blocks.filter(b => b !== victim)
      lines.push({ item: victim, kind: 'tomorrow', start: victim.start, end: victim.end })
    }
    const need = blocks.reduce((a, b) => a + durs.get(b.key)!, 0)
    if (need > avail) {
      const f = avail / need
      durs = new Map(blocks.map(b => [b.key, Math.max(15, Math.floor((durs.get(b.key)! * f) / 5) * 5)]))
    }
    // Pack forward, never earlier than the original start, never past the segment end.
    let t = sg.s
    const placed = blocks.map(b => { const d = durs.get(b.key)!; const st = Math.max(t, b.startMin); t = st + d; return { b, st, d } })
    // If honouring original starts overflowed, pack tightly instead.
    if (t > sg.e) { t = sg.s; for (const p of placed) { p.st = t; t += p.d } }
    for (const p of placed) {
      const dur0 = p.b.endMin - p.b.startMin
      const kind: ReplanLine['kind'] = p.d < dur0 ? 'shrunk' : p.st !== p.b.startMin ? 'moved' : 'same'
      lines.push({ item: p.b, kind, start: fromMin(p.st), end: fromMin(p.st + p.d) })
    }
  }
  for (const f of fixed) if (f.end) lines.push({ item: f, kind: 'fixed', start: f.start, end: f.end })
  lines.sort((a, b) => (a.kind === 'tomorrow' ? 1 : 0) - (b.kind === 'tomorrow' ? 1 : 0) || toMin(a.start) - toMin(b.start))
  const lastEnd = Math.max(cursor0, ...lines.filter(l => l.kind !== 'tomorrow' && l.end).map(l => toMin(l.end!)))
  return { lines, endsAt: fromMin(lastEnd), changed: lines.filter(l => l.kind === 'moved' || l.kind === 'shrunk' || l.kind === 'tomorrow').length }
}

/** Minutes behind: the current block hasn't been started 10+ min after its start. */
export function behindBy(items: ActivityInstance[], nowMinutes: number, started: Record<string, number>) {
  const cur = items.find(i => i.status === 'active' && i.end && !i.completion)
  if (!cur || started[cur.key]) return { min: 0, item: undefined as ActivityInstance | undefined }
  const late = nowMinutes - cur.startMin
  return late >= 10 ? { min: late, item: cur } : { min: 0, item: undefined }
}

/* =====================================================================
 * 5 · Energy-aware swaps
 * ===================================================================== */
const DEEP: Category[] = ['Development', 'Research', 'Content']
const LIGHT: Category[] = ['Reading', 'Mindset', 'Personal', 'Reflection', 'Other', 'Trading']

export interface EnergyProfile { byHour: Map<number, number>; peakHours: number[]; dipHours: number[]; enough: boolean }

export function energyProfile(rows: { hour: number; avg: number; n: number }[]): EnergyProfile {
  const good = rows.filter(r => r.n >= 2)
  const byHour = new Map(good.map(r => [r.hour, r.avg]))
  const enough = good.length >= 3 && good.reduce((a, r) => a + r.n, 0) >= 8
  const sorted = [...good].sort((a, b) => b.avg - a.avg)
  const peakHours = sorted.filter(r => r.avg >= 2.4).slice(0, 4).map(r => r.hour)
  const dipHours = sorted.filter(r => r.avg <= 1.9).map(r => r.hour)
  return { byHour, peakHours, dipHours, enough }
}

const blockEnergy = (i: { startMin: number; endMin: number }, p: EnergyProfile) => {
  const hs: number[] = []
  for (let m = i.startMin; m < i.endMin; m += 60) { const v = p.byHour.get(Math.floor(m / 60)); if (v != null) hs.push(v) }
  return hs.length ? hs.reduce((a, b) => a + b, 0) / hs.length : null
}
export const isBestTime = (i: ActivityInstance, p: EnergyProfile) =>
  p.enough && DEEP.includes(i.category) && p.peakHours.includes(Math.floor(i.startMin / 60))

/** At most one swap: a deep-work block in a low-energy slot ⇄ a light block in a high-energy slot of similar length. */
export function suggestSwap(items: ActivityInstance[], p: EnergyProfile, nowMinutes: number) {
  if (!p.enough) return null
  const ahead = items.filter(i => !i.completion && i.end && i.startMin > nowMinutes && !isFixed(i))
  let best: { deep: ActivityInstance; light: ActivityInstance; gain: number } | null = null
  for (const d of ahead.filter(i => DEEP.includes(i.category))) {
    const ed = blockEnergy(d, p); if (ed == null) continue
    for (const l of ahead.filter(i => LIGHT.includes(i.category))) {
      const el = blockEnergy(l, p); if (el == null) continue
      const len = (x: ActivityInstance) => x.endMin - x.startMin
      if (Math.abs(len(d) - len(l)) > 15) continue
      const gain = el - ed
      if (gain >= 0.5 && (!best || gain > best.gain)) best = { deep: d, light: l, gain }
    }
  }
  return best
}

/* =====================================================================
 * 6 · Deadline auto-slotting
 * ===================================================================== */
export const targetBlockFor = (target: Deadline['target'], blocks: ScheduleBlock[]) =>
  target === 'assignments'
    ? blocks.find(b => /assign/i.test(b.id))
    : blocks.find(b => /crm|client/i.test(b.id) || (b.category === 'Business' && /client/i.test(b.title))) ?? blocks.find(b => b.category === 'Business')

/**
 * Split `effortMin` into ≥30-min chunks on days before the due date, filling the target
 * block's free minutes (after other deadlines' chunks). Earlier days first, spread evenly.
 */
export function slotDeadline(opts: {
  effortMin: number
  from: string
  due: string
  capacity: (date: string) => number // free minutes in the target block that day
}): { chunks: DeadlineChunk[]; short: number; lastDay?: string; tight: boolean } {
  const { effortMin, from, due, capacity } = opts
  const days: { date: string; cap: number }[] = []
  for (let d = from; d < due; d = addDays(d, 1)) { const cap = capacity(d); if (cap >= 30) days.push({ date: d, cap }) }
  if (!days.length) {
    const cap = capacity(due)
    if (cap >= 30) days.push({ date: due, cap })
  }
  const alloc = new Map<string, number>()
  let left = effortMin
  // Even spread, then top up earlier days.
  const even = Math.max(30, Math.ceil(effortMin / Math.max(1, days.length) / 15) * 15)
  for (const d of days) { if (left <= 0) break; const m = Math.min(d.cap, even, left); if (m >= 30 || m === left) { alloc.set(d.date, m); left -= m } }
  for (const d of days) { if (left <= 0) break; const have = alloc.get(d.date) ?? 0; const m = Math.min(d.cap - have, left); if (m > 0 && have + m >= 30) { alloc.set(d.date, have + m); left -= m } }
  const chunks = [...alloc.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([date, min]) => ({ date, min, done: false }))
  const lastDay = chunks[chunks.length - 1]?.date
  const freeDaysAfter = lastDay ? days.filter(d => d.date > lastDay && (alloc.get(d.date) ?? 0) < d.cap).length : 0
  return { chunks, short: Math.max(0, left), lastDay, tight: !!lastDay && freeDaysAfter === 0 }
}

/** Minutes already promised to deadlines in the target block on a date. */
export const committed = (deadlines: Deadline[], target: Deadline['target'], date: string, exceptId?: string) =>
  deadlines.filter(d => !d.done && d.target === target && d.id !== exceptId).flatMap(d => d.chunks).filter(c => c.date === date && !c.done).reduce((a, c) => a + c.min, 0)
