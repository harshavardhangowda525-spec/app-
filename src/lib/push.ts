import { useEffect, useMemo, useRef, useState } from 'react'
import { apiUrl } from './apiBase'
import { useCloud } from './cloud'
import { sum, targets } from './health'
import { followUpsDue } from './insightsPlus'
import { buildDay, templateFor } from './schedule'
import { addDays, dateKey, fmtDur, parseKey, toMin } from './time'
import type { NotifyPrefs } from './types'
import { useStore, type Data } from '../store/useStore'

/**
 * Phone push reminders. The app works out the next ~36 h of reminders and hands them to the server
 * (/api/push), which sends each one at its time via Web Push — so they arrive even when Kairo is closed.
 */
export const VAPID_PUBLIC = 'BNrxonOTJYHsyDkhPQvuCnRNF1XFD44itAsM187BmGiCoBg9kVi3zaN1AsW3cQlqqAeTzPDK0hHQg4akE1N3WcY'
const WATER_AT = 'kairo-water-at'

export interface Notice { id: string; at: number; title: string; body: string; url: string; tag?: string; actions?: { action: string; title: string }[] }

export const pushSupported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const b64ToU8 = (b64: string) => { const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)) }

async function authed(body: unknown) {
  const token = useCloud.getState().session?.token
  if (!token) throw new Error('Sign in (Settings → Account & sync) so reminders can reach this phone when Kairo is closed.')
  const r = await fetch(apiUrl('/api/push'), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || `Push error ${r.status}`)
  return j
}

export async function currentSubscription() {
  if (!pushSupported()) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return (await reg?.pushManager.getSubscription()) ?? null
}

export async function enablePush() {
  if (!pushSupported()) throw new Error('This browser can’t receive push notifications. Install Kairo to your home screen (Chrome on Android).')
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications are blocked for Kairo — allow them in the browser’s site settings.')
  const reg = await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(VAPID_PUBLIC) })
  await authed({ op: 'subscribe', sub: sub.toJSON() })
  lastQueued = ''
  return true
}
export async function disablePush() {
  const sub = await currentSubscription()
  if (sub) { await authed({ op: 'unsubscribe', endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe() }
}
export const sendTestPush = () => authed({ op: 'test' })

const inQuiet = (d: Date, p: NotifyPrefs) => {
  const m = d.getHours() * 60 + d.getMinutes(), a = toMin(p.quietFrom), b = toMin(p.quietTo)
  return a <= b ? m >= a && m < b : m >= a || m < b
}
const at = (date: string, hhmm: string | number) => { const d = parseKey(date); const m = typeof hhmm === 'number' ? hhmm : toMin(hhmm); d.setHours(Math.floor(m / 60), m % 60, 0, 0); return d }

/** Everything Kairo should ping about in the next ~36 hours, honouring the user's switches and quiet hours. */
export function buildNotices(data: Data, now = new Date()): Notice[] {
  const p = data.notifyPrefs
  const out: Notice[] = []
  const today = dateKey(now)
  const nowMs = +now, horizon = nowMs + 36 * 3600e3
  for (const date of [today, addDays(today, 1)]) {
    const items = buildDay({ date, today, nowMinutes: date === today ? now.getHours() * 60 + now.getMinutes() : 0, template: templateFor(date, data.templates, data.settings.weekendDays), overrides: data.overrides, extras: data.extras, completions: data.completions })
    for (const i of items) {
      if (i.completion || !i.end) continue
      const start = at(date, i.startMin)
      if (p.blockStart && +start > nowMs) out.push({ id: `s:${i.key}:${i.start}`, at: +start, title: `▶ ${i.title} starts now`, body: `${fmtDur(i.endMin - i.startMin)} · ${i.category}`, url: `/?focus=${encodeURIComponent(i.key)}`, tag: `blk:${i.key}`, actions: [{ action: 'focus', title: 'Start focus' }, { action: 'snooze', title: 'Snooze 10 min' }] })
      const late = +start + 10 * 60e3
      if (p.late && i.category !== 'Recovery' && late > nowMs && !data.blockStarts[i.key] && i.endMin - i.startMin >= 30)
        out.push({ id: `l:${i.key}:${i.start}`, at: late, title: `⏱ ${i.title} — 10 min late`, body: 'Tap to re-plan the rest of your day.', url: '/?replan=1', tag: `blk:${i.key}`, actions: [{ action: 'replan', title: 'Re-plan my day' }] })
    }
    if (p.followUps) {
      const due = followUpsDue(data, date).filter(l => l.nextFollowUp === date || date === today)
      const t = at(date, '09:30')
      if (due.length && +t > nowMs) out.push({ id: `f:${date}`, at: +t, title: `📞 ${due.length} client follow-up${due.length > 1 ? 's' : ''} due today`, body: due.slice(0, 3).map(l => `${l.contactName || l.businessName} (${l.stage.toLowerCase()})`).join(' · '), url: '/?tab=business' })
    }
    if (p.goodNight) {
      const sleep = items.find(i => i.id === 'sleep')
      const t = at(date, sleep ? sleep.startMin + 15 : '21:45')
      if (+t > nowMs) out.push({ id: `g:${date}`, at: +t, title: '🌙 Time to wind down', body: 'Shut down the day in Kairo, then tap Good night.', url: '/?shutdown=1' })
    }
  }
  // Sunday 7 PM: weekly story ready
  for (const date of [today, addDays(today, 1)]) {
    if (parseKey(date).getDay() !== 0) continue
    const t7 = at(date, '19:00')
    if (+t7 > nowMs) out.push({ id: `st:${date}`, at: +t7, title: '▶ Your week story is ready', body: 'Focus, gym, fuel, calls and your gems — 5 slides.', url: '/?story=1' })
  }
  const t = targets(data.healthProfile)
  if (p.fuel && t) {
    const eat = sum(data.meals.filter(m => m.date === today))
    const gap = Math.round(t.kcal - eat.kcal), pg = Math.round(t.protein - eat.protein)
    const when = at(today, '19:00')
    if (+when > nowMs && gap >= 200) out.push({ id: `k:${today}:${Math.round(eat.kcal)}`, at: +when, title: `🍽 ${gap} kcal short${pg >= 10 ? ` · ${pg} g protein` : ''}`, body: 'Open Close-today’s-gap for quick bulk combos.', url: '/?tab=health&gap=1', actions: [{ action: 'gap', title: 'See options' }] })
  }
  if (p.water) {
    const glasses = data.water[today] ?? 0
    let last = 0; try { last = Number(localStorage.getItem(WATER_AT) || 0) } catch { /* no storage */ }
    const base = last && dateKey(new Date(last)) === today ? last + 3 * 3600e3 : +at(today, '11:00')
    const when = Math.max(base, nowMs + 60e3)
    const hh = new Date(when).getHours() * 60 + new Date(when).getMinutes()
    if (glasses < data.targets2.waterGlasses && hh >= 8 * 60 && hh <= 20 * 60 + 30 && dateKey(new Date(when)) === today)
      out.push({ id: `w:${today}:${glasses}`, at: when, title: '💧 Water check', body: `${glasses} / ${data.targets2.waterGlasses} glasses today`, url: '/?tab=health' })
  }
  return out.filter(n => n.at > nowMs && n.at < horizon && !inQuiet(new Date(n.at), p)).sort((a, b) => a.at - b.at).slice(0, 250)
}

let lastQueued = ''

/** Keeps the server's reminder queue in step with the schedule. Returns whether push is active on this device. */
export function usePushSync() {
  const data = useStore()
  const hydrated = useStore(s => s.hydrated)
  const session = useCloud(s => s.session)
  const [subscribed, setSubscribed] = useState(false)
  const timer = useRef<number>()
  useEffect(() => { currentSubscription().then(s => setSubscribed(!!s)).catch(() => {}) }, [session])
  // remember when water was last logged (for the 3-hour nudge)
  const water = data.water[dateKey()] ?? 0
  const prevWater = useRef(water)
  useEffect(() => { if (water > prevWater.current) try { localStorage.setItem(WATER_AT, String(Date.now())) } catch { /* */ } prevWater.current = water }, [water])
  const minute = Math.floor(Date.now() / (15 * 60e3)) // refresh at least every 15 min while open
  const notices = useMemo(() => (hydrated ? buildNotices(data) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hydrated, data.templates, data.overrides, data.extras, data.completions, data.blockStarts, data.meals, data.water, data.leads, data.notifyPrefs, data.healthProfile, minute])
  useEffect(() => {
    if (!hydrated || !session || !subscribed) return
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      const sig = JSON.stringify(notices.map(n => [n.id, n.at]))
      if (sig === lastQueued) return
      authed({ op: 'queue', notices }).then(() => { lastQueued = sig }).catch(() => {})
    }, 3000)
    return () => clearTimeout(timer.current)
  }, [notices, hydrated, session, subscribed])
  return subscribed
}
