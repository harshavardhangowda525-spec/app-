import { callsTarget } from './planUpgrade'
import { doneOn, focusMinutes, sales } from './analytics'
import { sum, targets } from './health'
import { personalRecords, syllabusCoverage, weightTrend } from './insightsPlus'
import { templateFor } from './schedule'
import { addDays, dateKey, diffDays, parseKey, weekOf } from './time'
import type { Data } from '../store/useStore'

/* =====================================================================
 * 1 · Day Orb — six life bands, each 0..1, from data Kairo already has
 * ===================================================================== */
export type BandKey = 'gym' | 'study' | 'fuel' | 'business' | 'sleep' | 'focus'
export interface Band { key: BandKey; label: string; color: string; value: number; applies: boolean; detail: string }
export const BAND_META: Record<BandKey, { label: string; color: string; weight: number }> = {
  gym: { label: 'Gym', color: '#ff5a45', weight: 1 },
  study: { label: 'Study', color: '#ffd27a', weight: 1.2 },
  fuel: { label: 'Fuel', color: '#4bdc63', weight: 1 },
  business: { label: 'Business', color: '#8fa8ff', weight: 1.2 },
  sleep: { label: 'Sleep', color: '#eeedea', weight: 0.8 },
  focus: { label: 'Focus', color: '#ff7a38', weight: 1 },
}
const clamp = (v: number) => Math.max(0, Math.min(1, v))

export function dayBands(data: Data, date: string): Band[] {
  const blocks = templateFor(date, data.templates, data.settings.weekendDays).blocks
  // gym: gym block done or a workout logged
  const gymDone = doneOn(data, date, blocks.filter(b => b.category === 'Fitness').map(b => b.id)) || data.workouts.some(w => w.date === date)
  // study: study/assignment blocks done + study minutes (60 min = full)
  const studyIds = blocks.filter(b => b.category === 'Education').map(b => b.id)
  const studyMin = data.studySessions.filter(s => s.date === date).reduce((a, s) => a + s.minutes, 0) + focusMinutes(data, date, c => c === 'Education')
  const studyBlocks = studyIds.length ? studyIds.filter(id => data.completions[`${date}:${id}`]?.status === 'done').length / studyIds.length : 0
  const study = clamp(Math.max(studyBlocks, studyMin / 60))
  // fuel: 60% calories, 40% protein vs targets
  const t = targets(data.healthProfile)
  const eat = sum(data.meals.filter(m => m.date === date))
  const fuel = t ? clamp(0.6 * Math.min(1, eat.kcal / t.kcal) + 0.4 * Math.min(1, eat.protein / t.protein)) : clamp(eat.kcal / 2600)
  // business: calls + DMs vs daily targets (only on days with business blocks)
  const bizApplies = blocks.some(b => b.category === 'Business')
  const s = sales(data, [date])
  const business = clamp(0.6 * (s.calls / Math.max(1, callsTarget(data.targets2, date))) + 0.4 * (s.dms / Math.max(1, data.targets2.outreachDms)) + Math.min(0.3, s.meetings * 0.15))
  // sleep: the night that ended this morning
  const sl = data.sleeps.find(r => r.date === date)
  const sleep = sl ? clamp(sl.score / 100) : 0
  // focus: 3 h of focus sessions = full
  const fm = focusMinutes(data, date)
  const focus = clamp(fm / 180)
  return [
    { key: 'gym', ...pick('gym'), value: gymDone ? 1 : 0, applies: true, detail: gymDone ? 'done' : 'to do' },
    { key: 'study', ...pick('study'), value: study, applies: studyIds.length > 0 || studyMin > 0, detail: `${Math.round(study * 100)}%` },
    { key: 'fuel', ...pick('fuel'), value: fuel, applies: true, detail: `${Math.round(fuel * 100)}%` },
    { key: 'business', ...pick('business'), value: business, applies: bizApplies || s.calls + s.dms > 0, detail: `${s.calls + s.dms} reach-outs` },
    { key: 'sleep', ...pick('sleep'), value: sleep, applies: true, detail: sl ? String(sl.score) : '—' },
    { key: 'focus', ...pick('focus'), value: focus, applies: true, detail: `${Math.floor(fm / 60)}h${String(fm % 60).padStart(2, '0')}` },
  ]
}
const pick = (k: BandKey) => ({ label: BAND_META[k].label, color: BAND_META[k].color })

export function dayScore(bands: Band[]) {
  const live = bands.filter(b => b.applies)
  const w = live.reduce((a, b) => a + BAND_META[b.key].weight, 0)
  return w ? Math.round((live.reduce((a, b) => a + b.value * BAND_META[b.key].weight, 0) / w) * 100) : 0
}

/* ---------- gems ---------- */
export type GemTier = 'radiant' | 'bright' | 'calm' | 'dull'
export interface Gem { date: string; score: number; tier: GemTier; color: string; full: number; strongest: BandKey | null }
export const GEM_NAME: Record<GemTier, string> = { radiant: 'Radiant gem', bright: 'Bright gem', calm: 'Calm gem', dull: 'Rough stone' }
export function gemFor(data: Data, date: string): Gem {
  const bands = dayBands(data, date)
  const score = dayScore(bands)
  const live = bands.filter(b => b.applies)
  const strongest = [...live].sort((a, b) => b.value - a.value)[0]
  const tier: GemTier = score >= 85 ? 'radiant' : score >= 70 ? 'bright' : score >= 55 ? 'calm' : 'dull'
  return { date, score, tier, color: tier === 'dull' ? '#8d8985' : strongest?.color ?? '#eeedea', full: live.filter(b => b.value >= 0.99).length, strongest: strongest?.key ?? null }
}
/** Consecutive days (up to yesterday, plus today if already earned) with at least a Calm gem. */
export function gemStreak(data: Data, today = dateKey()) {
  let d = gemFor(data, today).tier !== 'dull' ? today : addDays(today, -1)
  let n = 0
  while (n < 400 && gemFor(data, d).tier !== 'dull') { n++; d = addDays(d, -1) }
  return n
}
export function monthGems(data: Data, month: string, today = dateKey()) {
  const first = `${month}-01`
  const out: (Gem | null)[] = []
  for (let d = first; d.slice(0, 7) === month; d = addDays(d, 1)) out.push(d > today ? null : gemFor(data, d))
  return out
}

/* =====================================================================
 * 2 · Future You — projections from real trends + what-if
 * ===================================================================== */
export interface Projection {
  key: 'weight' | 'nios' | 'revenue' | 'savings'
  ready: boolean
  need?: string // what to log/set when not ready
  history: { x: number; y: number }[] // x = days from today (negative = past)
  future: (extra: number) => { x: number; y: number }[]
  headline: (extra: number) => { value: string; sub: string; good: boolean }
  goal?: number
  unit: string
  slider: { label: (v: number) => string; min: number; max: number; step: number; default: number }
}

const fmtDate = (d: string) => parseKey(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const inr = (v: number) => `₹${v >= 100000 ? `${(v / 100000).toFixed(1)}L` : v >= 1000 ? `${Math.round(v / 1000)}k` : Math.round(v)}`

export function projections(data: Data, today = dateKey()): Projection[] {
  /* ---- weight ---- */
  const wts = [...data.weights].sort((a, b) => a.date.localeCompare(b.date)).filter(w => w.date >= addDays(today, -42))
  const trend = weightTrend(data.weights, 28, today)
  const goalW = data.targets2.goalWeight
  const wHist = wts.map(w => ({ x: diffDays(w.date, today), y: w.kg }))
  const perDay = trend ? trend.perWeek / 7 : 0
  const last = wts[wts.length - 1]?.kg ?? data.healthProfile.weightKg ?? 0
  const weight: Projection = {
    key: 'weight', unit: 'kg', goal: goalW, ready: !!trend,
    need: trend ? undefined : 'Log your weight 3+ times over 2 weeks (Health → Body weight).',
    history: wHist,
    future: extra => Array.from({ length: 9 }, (_, i) => ({ x: i * 7, y: last + (perDay + (extra * 7) / 7700 / 7) * i * 7 })),
    headline: extra => {
      const rate = perDay + extra / 7700
      const in8 = last + rate * 56
      const toGoal = goalW && rate > 0 && goalW > last ? Math.ceil((goalW - last) / rate / 7) : null
      return { value: `${in8.toFixed(1)} kg`, sub: `by ${fmtDate(addDays(today, 56))}${toGoal ? ` · goal in ${toGoal} wks` : goalW ? '' : ' · set a goal weight'}`, good: rate > 0 }
    },
    slider: { label: v => `What if… +${v} kcal/day`, min: 0, max: 600, step: 50, default: 300 },
  }
  /* ---- NIOS ---- */
  const cov = syllabusCoverage(data.subjects)
  const ch = data.subjects.filter(s => !s.archived).flatMap(s => s.chapters)
  const doneRecent = ch.filter(c => c.done && c.doneAt && dateKey(new Date(c.doneAt)) >= addDays(today, -28)).length
  const perWeek = doneRecent / 4
  const sessions28 = data.studySessions.filter(s => s.date >= addDays(today, -28)).length + data.focusSessions.filter(f => f.date >= addDays(today, -28) && f.category === 'Education').length
  const chPerSession = sessions28 ? Math.max(0.2, doneRecent / sessions28) : 0.5
  const left = cov.total - cov.done
  const exam = data.targets2.niosExamDate
  const doneTimeline = ch.filter(c => c.done && c.doneAt).map(c => dateKey(new Date(c.doneAt!))).sort()
  const nHist: { x: number; y: number }[] = []
  for (let i = -42; i <= 0; i += 7) { const d = addDays(today, i); nHist.push({ x: i, y: doneTimeline.filter(x => x <= d).length + (cov.done - doneTimeline.length) }) }
  const nios: Projection = {
    key: 'nios', unit: 'chapters', goal: cov.total, ready: cov.total > 0 && perWeek > 0,
    need: cov.total === 0 ? 'Add your subjects & chapters in Study.' : 'Mark chapters done in Study to see your pace.',
    history: nHist,
    future: extra => { const r = perWeek + extra * chPerSession; return Array.from({ length: 13 }, (_, i) => ({ x: i * 7, y: Math.min(cov.total, cov.done + r * i) })) },
    headline: extra => {
      const r = perWeek + extra * chPerSession
      if (!left) return { value: 'Syllabus done ✓', sub: 'revise with spaced repetition', good: true }
      const days = r > 0 ? Math.ceil((left / r) * 7) : Infinity
      const fin = Number.isFinite(days) ? addDays(today, days) : null
      const buffer = fin && exam ? diffDays(exam, fin) : null
      return { value: fin ? `Done ${fmtDate(fin)}` : 'No pace yet', sub: exam && buffer != null ? (buffer >= 0 ? `exam ${fmtDate(exam)} · ✓ ${buffer} days buffer` : `⚠ ${-buffer} days after the exam`) : `${left} chapters left · set exam date in Study`, good: buffer == null || buffer >= 0 }
    },
    slider: { label: v => `What if… +${v} study session${v === 1 ? '' : 's'}/week`, min: 0, max: 7, step: 1, default: 2 },
  }
  /* ---- revenue ---- */
  const days28 = Array.from({ length: 28 }, (_, i) => addDays(today, -i))
  const s28 = sales(data, days28)
  const wonValue = data.leads.filter(l => l.stage === 'Won' && l.updatedAt >= parseKey(addDays(today, -28)).getTime()).reduce((a, l) => a + (l.quotedAmount ?? 0), 0)
  const callsPerDay = s28.calls / 28
  const perCall = s28.calls ? wonValue / s28.calls : 0
  const monthly = callsPerDay * 30 * perCall
  const rHist = [0, 1, 2, 3].map(w => { const ds = Array.from({ length: 7 }, (_, i) => addDays(today, -w * 7 - i)); return { x: -w * 7, y: sales(data, ds).calls * perCall * (30 / 7) } }).reverse()
  const revenue: Projection = {
    key: 'revenue', unit: '₹/mo', ready: s28.calls > 0 && perCall > 0,
    need: s28.calls ? 'Mark won leads with a quoted amount in Business to see revenue per call.' : 'Log calls in Business to see your pace.',
    history: rHist,
    future: extra => Array.from({ length: 13 }, (_, i) => ({ x: i * 7, y: (callsPerDay + extra) * 30 * perCall })),
    headline: extra => { const m = (callsPerDay + extra) * 30 * perCall; return { value: `${inr(monthly)} → ${inr(m)}`, sub: `per month at ${Math.round(callsPerDay + extra)} calls/day · ${inr(perCall)} per call`, good: m >= monthly } },
    slider: { label: v => `What if… +${v} calls/day`, min: 0, max: 20, step: 1, default: 5 },
  }
  /* ---- savings ---- */
  const budget = data.targets2.monthlyBudget, goalS = data.targets2.savingsGoal
  const months = [0, 1, 2].map(i => { const d = parseKey(today); d.setMonth(d.getMonth() - i); return d.toISOString().slice(0, 7) })
  const spendByMonth = months.map(m => data.expenses.filter(e => e.date.startsWith(m)).reduce((a, e) => a + e.amount, 0))
  const avgSpend = spendByMonth.filter(Boolean).length ? spendByMonth.filter(Boolean).reduce((a, b) => a + b, 0) / spendByMonth.filter(Boolean).length : 0
  const savedPerMonth = budget ? Math.max(0, budget - avgSpend) : 0
  const sHist = months.slice().reverse().map((_m, i) => ({ x: (i - 2) * 30, y: budget ? Math.max(0, budget - spendByMonth[2 - i]) * (i + 1) : 0 }))
  const savings: Projection = {
    key: 'savings', unit: '₹', goal: goalS ? goalS * 6 : undefined, ready: !!budget && avgSpend > 0,
    need: budget ? 'Log expenses in Money to see your savings pace.' : 'Set a monthly budget in Money.',
    history: sHist,
    future: extra => Array.from({ length: 7 }, (_, i) => ({ x: i * 30, y: (savedPerMonth + extra) * i })),
    headline: extra => { const six = (savedPerMonth + extra) * 6; return { value: inr(six), sub: `saved in 6 months${goalS ? ` · ${Math.round((six / (goalS * 6)) * 100)}% of goal` : ''}`, good: !goalS || six >= goalS * 6 } },
    slider: { label: v => `What if… spend ₹${v.toLocaleString('en-IN')} less/month`, min: 0, max: 10000, step: 500, default: 2000 },
  }
  return [weight, nios, revenue, savings]
}

/** The single habit change with the biggest relative payoff this week. */
export function biggestLever(ps: Projection[]) {
  const nios = ps.find(p => p.key === 'nios')!, rev = ps.find(p => p.key === 'revenue')!, wt = ps.find(p => p.key === 'weight')!
  if (nios.ready) {
    const a = nios.future(0), b = nios.future(2)
    const gain = (b[12]?.y ?? 0) - (a[12]?.y ?? 0)
    if (gain >= 1) return `2 more study sessions a week = ${Math.round(gain)} more chapters done in 12 weeks.`
  }
  if (rev.ready) return `5 more calls a day ≈ ${rev.headline(5).value.split('→')[1]?.trim()} a month.`
  if (wt.ready) return `+300 kcal a day moves your weight by ${((300 * 56) / 7700).toFixed(1)} kg more in 8 weeks.`
  return 'Log a little more and Kairo will find your biggest lever.'
}

/* =====================================================================
 * 3 · Weekly Story — numbers for one week vs the week before
 * ===================================================================== */
export function weekStory(data: Data, anyDay: string, today = dateKey()) {
  const days = weekOf(anyDay).filter(d => d <= today)
  const prev = weekOf(addDays(weekOf(anyDay)[0], -1))
  const focus = days.reduce((a, d) => a + focusMinutes(data, d), 0)
  const focusPrev = prev.reduce((a, d) => a + focusMinutes(data, d), 0)
  const gems = days.map(d => gemFor(data, d))
  const t = targets(data.healthProfile)
  const kcalHit = t ? days.filter(d => sum(data.meals.filter(m => m.date === d)).kcal >= t.kcal * 0.9).length : 0
  const gymDays = days.filter(d => dayBands(data, d).find(b => b.key === 'gym')!.value >= 1).length
  const s = sales(data, days)
  const won = data.leads.filter(l => l.stage === 'Won' && days.includes(dateKey(new Date(l.updatedAt))))
  const wIn = data.weights.filter(w => days.includes(w.date)).sort((a, b) => a.date.localeCompare(b.date))
  const wPrev = [...data.weights].filter(w => w.date < days[0]).sort((a, b) => b.date.localeCompare(a.date))[0]
  const wDelta = wIn.length && wPrev ? Math.round((wIn[wIn.length - 1].kg - wPrev.kg) * 10) / 10 : null
  const prs = [...personalRecords(data).entries()].filter(([, p]) => days.includes(p.date)).map(([name, p]) => ({ name, kg: p.kg, reps: p.reps }))
  const best = [...gems].sort((a, b) => b.score - a.score)[0]
  const avgScore = gems.length ? Math.round(gems.reduce((a, g) => a + g.score, 0) / gems.length) : 0
  // weakest band across the week → next week's focus
  const bandAvg = (k: BandKey) => { const v = days.map(d => dayBands(data, d).find(b => b.key === k)!).filter(b => b.applies); return v.length ? v.reduce((a, b) => a + b.value, 0) / v.length : 1 }
  const weakest = (['study', 'business', 'fuel', 'gym', 'sleep', 'focus'] as BandKey[]).map(k => ({ k, v: bandAvg(k) })).sort((a, b) => a.v - b.v)[0]
  const tip: Record<BandKey, string> = {
    study: 'study dipped — 2 extra sessions keeps NIOS on track.', business: 'outreach was light — protect your calling block.',
    fuel: 'you were short on calories — use Close today’s gap after 4 PM.', gym: 'gym days were missed — book them first in your week.',
    sleep: 'sleep scores were low — tap Good night earlier.', focus: 'focus time was low — start one 2-hour block each morning.',
  }
  return {
    days, focus, focusPrev, gems, kcalHit, gymDays, calls: s.calls, dms: s.dms, won: won.length, wonValue: won.reduce((a, l) => a + (l.quotedAmount ?? 0), 0),
    wDelta, prs, best, avgScore, radiant: gems.filter(g => g.tier === 'radiant').length, earned: gems.filter(g => g.tier !== 'dull').length,
    nextFocus: tip[weakest.k], weakest: weakest.k,
  }
}
export type WeekStory = ReturnType<typeof weekStory>
