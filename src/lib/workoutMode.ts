import { defaultMode, type ExMode } from '../data/exerciseLib'
import type { Workout, WorkoutSet } from './types'

export type { ExMode }
const PREF = 'kairo-ex-modes'
const prefs = (): Record<string, ExMode> => { try { return JSON.parse(localStorage.getItem(PREF) || '{}') } catch { return {} } }
/** Remember a per-exercise mode switch. */
export function rememberMode(name: string, mode: ExMode) { try { localStorage.setItem(PREF, JSON.stringify({ ...prefs(), [name.trim().toLowerCase()]: mode })) } catch { /* */ } }
/** User's remembered choice → saved mode → automatic type. */
export function modeFor(ex: { name: string; exId?: string; muscle?: string; mode?: ExMode }): ExMode {
  return ex.mode ?? prefs()[ex.name.trim().toLowerCase()] ?? defaultMode(ex)
}

export const mmss = (sec = 0) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`
export const e1rm = (s: { kg: number; reps: number }) => Math.round(s.kg * (1 + s.reps / 30) * 10) / 10

/** A set counts once it has its key number for the mode. */
export const setFilled = (s: WorkoutSet, m: ExMode) => (m === 'time' || m === 'cardio' ? (s.sec ?? 0) > 0 : s.reps > 0)

/** Short text for one set, e.g. "60×8", "25", "25 +10kg", "0:45", "20 min · 3.1 km". */
export function fmtSet(s: WorkoutSet, m: ExMode) {
  if (m === 'time') return mmss(s.sec)
  if (m === 'cardio') return `${Math.round((s.sec ?? 0) / 60)} min${s.km ? ` · ${s.km} km` : ''}`
  if (m === 'reps') return `${s.reps}${s.kg ? ` +${s.kg}kg` : ''}`
  return `${s.kg}×${s.reps}`
}

/** The number a PR is measured by: e1RM (weights), reps, seconds held, or km (else minutes) for cardio. */
export function score(s: WorkoutSet, m: ExMode) {
  if (m === 'time') return s.sec ?? 0
  if (m === 'cardio') return s.km ? s.km * 1000 : (s.sec ?? 0) / 60
  if (m === 'reps') return s.reps + (s.kg ? s.kg / 2.5 : 0)
  return e1rm(s)
}
export function prLabel(s: WorkoutSet, m: ExMode) {
  if (m === 'time') return mmss(s.sec)
  if (m === 'cardio') return s.km ? `${s.km} km` : `${Math.round((s.sec ?? 0) / 60)} min`
  if (m === 'reps') return `${s.reps} reps${s.kg ? ` +${s.kg} kg` : ''}`
  return `${s.kg} kg`
}

/** Best previous value per exercise name, using that exercise's mode. */
export function bestByName(workouts: Workout[]) {
  const m = new Map<string, number>()
  for (const w of workouts) for (const e of w.exercises) {
    const mode = modeFor(e)
    for (const s of e.sets) { if (!setFilled(s, mode)) continue; const k = e.name.trim().toLowerCase(); m.set(k, Math.max(m.get(k) ?? 0, score(s, mode))) }
  }
  return m
}

/** Blank sets for a new exercise in a mode. */
export function blankSets(m: ExMode) {
  if (m === 'time') return [30, 30, 30].map(sec => ({ kg: 0, reps: 0, sec, done: false }))
  if (m === 'cardio') return [{ kg: 0, reps: 0, sec: 20 * 60, km: 0, done: false }]
  if (m === 'reps') return [15, 15, 15].map(reps => ({ kg: 0, reps, done: false }))
  return [0, 1, 2].map(() => ({ kg: 0, reps: 10, done: false }))
}
