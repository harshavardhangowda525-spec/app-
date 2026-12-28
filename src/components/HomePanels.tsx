import { motion } from 'framer-motion'
import { ArrowUp, BarChart3, Bell, CalendarDays, Check, ChevronLeft, ChevronRight, ChevronsRight, Clock, Play, Search as SearchIcon, Snowflake, Timer, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { hasRecords, statsFor } from '../lib/analytics'
import { useDay, useNow, useWide } from '../lib/hooks'
import { parseQuickAdd } from '../lib/quickAdd'
import { addDays, dateKey, fmt12, fmtDur, fmtRange, pad, parseKey, prettyDate, weekdayLong, weekdayShort } from '../lib/time'
import type { ActivityInstance, Category } from '../lib/types'
import { useNav, type Page, type Tab } from '../store/nav'
import { useStore } from '../store/useStore'
import { countdown, feastOn, inChristmasWeek } from '../winter/season'
import { useSnow } from '../winter/Stage'
import { BestTimeBadge } from './DayFlow'
import { TaskRow } from './Tasks'
import { Sheet } from './ui'
import { VoiceButton } from './VoiceCapture'

const PILL = 'inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-[#eeedea] text-[#191818] text-sm font-semibold whitespace-nowrap'

export function Panel({ icon, title, right, children, className = '', hero, bank }: { icon: ReactNode; title: string; right?: ReactNode; children: ReactNode; className?: string; hero?: boolean; bank?: string }) {
  return (
    <section data-snow={hero ? 19 : 15} data-hero={hero || undefined} data-bank={bank} className={`glass rounded-[24px] p-4 min-w-0 flex flex-col ${className}`}>
      <div className="flex items-center gap-3 min-h-9 mb-3.5">
        <span className="size-8 rounded-full bg-[#eeedea] text-[#191818] grid place-items-center shrink-0">{icon}</span>
        <h2 className="text-[19px] font-semibold flex-1 min-w-0 truncate">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  )
}

/* ---------- top bar ---------- */
export function TopBar({ showBrand }: { showBrand?: boolean }) {
  const name = useStore(s => s.settings.name)
  const { open } = useNav()
  const setSnow = useSnow(s => s.set)
  const now = useNow(60000)
  const { items } = useDay(dateKey(now), now)
  const [bell, setBell] = useState(false)
  const next = items.filter(i => i.status === 'active' || i.status === 'upcoming').slice(0, 5)
  const ib = 'size-11 rounded-full grid place-items-center glass shrink-0'
  return (
    <div className="flex items-center gap-2 lg:gap-3 lg:mb-9 flex-wrap lg:flex-nowrap">
      {showBrand && <div className="text-[21px] font-semibold flex-1">Kairo</div>}
      <div className="order-last lg:order-none basis-full lg:basis-0 lg:flex-1 mt-5 lg:mt-0 min-w-0"><Search /></div>
      <VoiceButton className="!size-11 shrink-0" />
      <button className={ib} aria-label="Coming up" onClick={() => setBell(true)}><Bell size={19} /></button>
      <button className={ib} aria-label="Snow controls" onClick={() => setSnow({ sheet: true })}><Snowflake size={19} /></button>
      <button onClick={() => open('settings')} aria-label="Settings" className="flex items-center gap-3 text-left">
        <span className="size-11 rounded-full bg-[#eeedea] text-[#191818] grid place-items-center text-lg font-semibold shrink-0">{(name || 'K')[0].toUpperCase()}</span>
        <span className="hidden xl:block leading-tight"><span className="block font-semibold text-[15px]">{name || 'Kairo'}</span><span className="text-[13px] text-ink-2">{weekdayLong(dateKey(now))}, {prettyDate(dateKey(now))}</span></span>
      </button>
      <Sheet open={bell} onClose={() => setBell(false)} title="Coming up">
        <div className="space-y-1 pb-2">
          {next.map(i => <div key={i.key} className="flex gap-3 py-2.5 border-b border-white/8 text-sm"><span className="w-20 shrink-0 text-ink-2 tabular-nums">{fmt12(i.start)}</span><span className="font-semibold">{i.title}</span></div>)}
          {!next.length && <p className="text-sm text-ink-2 py-2">Nothing left today.</p>}
          <div className="flex gap-2 pt-3">
            <button className={`${PILL} flex-1`} onClick={() => { setBell(false); open('settings') }}>Reminder settings</button>
            <button className="flex-1 h-9 rounded-full glass text-sm font-semibold" onClick={() => { setBell(false); open('habits') }}>All reminders</button>
          </div>
        </div>
      </Sheet>
    </div>
  )
}

const PLACES: [string, Tab | null, Page | null][] = [
  ['Focus timer', 'focus', null], ['Health, food and water', 'health', null], ['Business', 'business', null], ['Insights', 'insights', null], ['Workouts', null, 'workouts'], ['Study tracker', null, 'study'],
  ['Trading journal', null, 'trading'], ['Reading tracker', null, 'reading'], ['Daily journal', null, 'journal'], ['Manifestations', null, 'manifest'], ['Money and expenses', null, 'money'], ['Projects', null, 'projects'],
  ['Quarterly goals', null, 'goals'], ['Content studio', null, 'content'], ['Research library', null, 'research'], ['Timetable', null, 'timetable'], ['Gem vault', null, 'vault'], ['Future you', null, 'future'], ['Settings and backup', null, 'settings'],
]

function Search() {
  const [q, setQ] = useState('')
  const [foc, setFoc] = useState(false)
  const [lib, setLib] = useState<string[]>([])
  const leads = useStore(s => s.leads), subjects = useStore(s => s.subjects), books = useStore(s => s.books), projects = useStore(s => s.projects)
  const { setTab, open, openTask } = useNav()
  const now = useNow(60000)
  const { items } = useDay(dateKey(now), now)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!foc) return
    const h = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setFoc(false) }
    document.addEventListener('pointerdown', h)
    if (!lib.length) import('../data/exerciseLib').then(m => setLib(m.EXERCISES.map(e => e.name))).catch(() => {})
    return () => document.removeEventListener('pointerdown', h)
  }, [foc, lib.length])
  const t = q.trim().toLowerCase()
  const hits = useMemo(() => {
    if (!t) return []
    const all: [string, string, () => void][] = [
      ...items.map(i => [i.title, fmt12(i.start), () => openTask(i.key)] as [string, string, () => void]),
      ...PLACES.map(([l, tab, page]) => [l, 'Page', () => (page ? open(page) : setTab(tab!))] as [string, string, () => void]),
      ...leads.map(l => [l.businessName, `Lead, ${l.stage.toLowerCase()}`, () => setTab('business')] as [string, string, () => void]),
      ...projects.map(p => [p.name, 'Project', () => open('projects')] as [string, string, () => void]),
      ...subjects.map(s => [s.name, 'Subject', () => open('study')] as [string, string, () => void]),
      ...books.map(b => [b.title, 'Book', () => open('reading')] as [string, string, () => void]),
      ...lib.map(n => [n, 'Exercise', () => open('workouts')] as [string, string, () => void]),
    ]
    return all.filter(x => x[0]?.toLowerCase().includes(t)).slice(0, 6)
  }, [t, items, leads, projects, subjects, books, lib, open, openTask, setTab])
  const go = (f: () => void) => { setQ(''); setFoc(false); f() }
  return (
    <div ref={box} className="relative z-20">
      <div data-snow={9} data-bank="search" className="glass rounded-[25px] flex items-center h-[50px] pl-4 pr-2">
        <SearchIcon size={19} className="shrink-0" />
        <input value={q} onChange={e => setQ(e.target.value)} onFocus={() => setFoc(true)} aria-label="Search" placeholder="Search blocks, leads, exercises"
          onKeyDown={e => { if (e.key === 'Enter' && hits[0]) go(hits[0][2]); if (e.key === 'Escape') setFoc(false) }}
          className="flex-1 min-w-0 h-full bg-transparent outline-none text-base px-3 placeholder:text-ink-3" />
        {q && <button aria-label="Clear search" onClick={() => setQ('')} className="size-10 grid place-items-center text-ink-2"><X size={17} /></button>}
      </div>
      {foc && t && (
        <div data-nosnow className="absolute inset-x-0 top-[58px] rounded-[22px] bg-[#232121] border border-white/15 p-2 shadow-[0_30px_60px_-10px_#000]">
          {hits.map(([l, k, f], i) => (
            <button key={i} onClick={() => go(f)} className="w-full min-h-11 px-3.5 rounded-[14px] flex items-center justify-between gap-3 text-left text-[15px] hover:bg-white/8 focus:bg-white/8">
              <span className="truncate">{l}</span><span className="text-[13px] text-ink-2 shrink-0">{k}</span>
            </button>
          ))}
          {!hits.length && <p className="px-3.5 py-2.5 text-sm text-ink-2">Nothing matches “{q.trim()}”.</p>}
        </div>
      )}
    </div>
  )
}

/* ---------- today ---------- */
const stepKey = 'kairo-steps'
function useSteps() {
  const [m, setM] = useState<Record<string, number[]>>(() => { try { const o = JSON.parse(localStorage.getItem(stepKey) ?? '{}'); const t = dateKey(); return Object.fromEntries(Object.entries(o).filter(([k]) => k.startsWith(t))) as Record<string, number[]> } catch { return {} } })
  const toggle = (key: string, i: number) => {
    const cur = m[key] ?? [], next = cur.includes(i) ? cur.filter(x => x !== i) : [...cur, i], o = { ...m, [key]: next }
    setM(o); try { localStorage.setItem(stepKey, JSON.stringify(o)) } catch { /* private mode */ }
    return next.length
  }
  return { m, toggle }
}

export function TodayPanel({ date, today, items, now, left, startedAt, onDone, onOpen, onStart, onSkip, onFocus, onToday }: {
  date: string; today: string; items: ActivityInstance[]; now: Date; left: number; startedAt: Record<string, number>
  onDone: (i: ActivityInstance) => void; onOpen: (i: ActivityInstance) => void; onStart: (i: ActivityInstance) => void; onSkip: (i: ActivityInstance) => void; onFocus: (i: ActivityInstance) => void; onToday: () => void
}) {
  const isToday = date === today
  const wide = useWide()
  const [all, setAll] = useState(false)
  const [pill, setPill] = useState(true)
  const { m, toggle } = useSteps()
  const live = items.filter(i => i.status === 'active' || i.status === 'upcoming')
  const cur = live.find(i => i.status === 'active') ?? live[0]
  const two = cur ? [cur, ...live.filter(i => i !== cur && i.startMin >= cur.startMin).slice(0, 1)] : []
  const read = useStore(s => s.books)
  const nowM = now.getHours() * 60 + now.getMinutes()
  const list = all || !isToday
  return (
    <Panel hero={!wide} bank="hero" icon={<CalendarDays size={17} />} title={isToday ? 'Today' : `${weekdayShort(date)}, ${prettyDate(date)}`}
      right={isToday ? <button className={PILL} onClick={() => setAll(v => !v)}>{all ? 'See two' : 'See all'}</button> : <button className={PILL} onClick={onToday}>Back to today</button>}>
      {list ? (
        <div className="space-y-2 lg:max-h-[430px] lg:overflow-y-auto no-scrollbar" data-nosnow>
          {items.map(i => <TaskRow key={i.key} item={i} onClick={() => onOpen(i)} />)}
          {!items.length && <p className="text-sm text-ink-2 py-3">No blocks on this day.</p>}
        </div>
      ) : (
        <div className="@container flex-1 grid" data-nosnow><div className="grid @xl:grid-cols-2 gap-3.5">
          {two.map((i, n) => {
            const steps = i.checklist ?? [], ticks = (m[i.key] ?? []).filter(x => x < steps.length), active = i.status === 'active'
            const pct = steps.length ? Math.round((ticks.length / steps.length) * 100) : active && i.end ? Math.round(((nowM - i.startMin) / Math.max(1, i.endMin - i.startMin)) * 100) : 0
            const book = i.module === 'reading' ? read.find(b => b.status === 'reading' && (i.id === 'read-pm' ? b.slot === 'evening' : b.slot !== 'evening')) : undefined
            const desc = book ? `${book.title}, page ${book.currentPage} of ${book.totalPages}` : i.description
            return (
              <div key={i.key} className="panel-in rounded-[22px] p-4 flex flex-col gap-2.5 border border-white/13" style={{ background: 'linear-gradient(140deg,rgb(255 255 255/.17),rgb(255 255 255/.05))' }}>
                <div className="flex items-start gap-2">
                  <button onClick={() => onOpen(i)} className="flex-1 min-w-0 text-left">
                    <span className="block text-[17px] font-semibold leading-snug">{i.title}<BestTimeBadge item={i} /></span>
                    <span className="block text-[13px] text-ink-2 mt-0.5">{fmtRange(i.start, i.end)}{active ? (i.end ? ` · ${fmtDur(i.endMin - nowM)} left` : ' · now') : ` · in ${fmtDur(i.startMin - nowM)}`}</span>
                  </button>
                  <motion.button whileTap={{ scale: 0.85 }} onClick={() => onDone(i)} aria-label={`Finish ${i.title}`} className="size-10 rounded-full bg-[#eeedea] text-[#191818] grid place-items-center shrink-0 hover:bg-success transition-colors"><Check size={19} strokeWidth={2.4} /></motion.button>
                </div>
                {desc && <p className="text-[13px] text-ink-2 leading-snug">{desc}</p>}
                {steps.length > 0 && <div>{steps.map((c, k) => {
                  const on = ticks.includes(k)
                  return (
                    <button key={k} aria-pressed={on} onClick={() => { if (toggle(i.key, k) === steps.length) onDone(i) }} className={`w-full min-h-10 flex items-center gap-2.5 text-left text-sm ${on ? 'text-ink-2' : ''}`}>
                      <span className={`size-[22px] rounded-full border-[1.6px] grid place-items-center shrink-0 ${on ? 'bg-success border-success text-[#04260b]' : 'border-white/40'}`}>{on && <Check size={13} strokeWidth={3} />}</span>{c}
                    </button>
                  )
                })}</div>}
                <div className="flex flex-wrap gap-2 mt-auto pt-0.5">
                  {i.end && <button onClick={() => onFocus(i)} className="h-9 px-3.5 rounded-full bg-white/10 text-[13px] font-semibold flex items-center gap-1.5"><Timer size={15} /> Focus</button>}
                  {active && i.end && !startedAt[i.key] && <button onClick={() => onStart(i)} className="h-9 px-3.5 rounded-full bg-white/10 text-[13px] font-semibold flex items-center gap-1.5"><Play size={14} /> Start</button>}
                  <button onClick={() => onSkip(i)} className="h-9 px-3.5 rounded-full bg-white/10 text-[13px] font-semibold flex items-center gap-1.5"><ChevronsRight size={15} /> Skip</button>
                </div>
                <div className="flex items-center gap-2.5 text-sm tabular-nums">
                  <div className="flex-1 h-3 rounded-full bg-white/12 overflow-hidden"><div className={`h-full rounded-full transition-[width] duration-700 ${n ? 'bg-success' : 'cane'}`} style={{ width: `${Math.max(4, Math.min(100, pct))}%` }} /></div>{Math.max(0, Math.min(100, pct))}%
                </div>
              </div>
            )
          })}
          {!two.length && <p className="text-[15px] text-ink-2 py-2">No more blocks today. Tap See all to look back at the day.</p>}
        </div></div>
      )}
      {!list && pill && left > 0 && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-full bg-white/9 min-h-12 pl-5 pr-1.5 text-[15px]">
          <span>{left} block{left === 1 ? '' : 's'} left today. Keep it up</span>
          <button aria-label="Dismiss" onClick={() => setPill(false)} className="size-9 rounded-full bg-[#eeedea] text-[#191818] grid place-items-center shrink-0"><X size={17} /></button>
        </div>
      )}
    </Panel>
  )
}

/* ---------- calendar ---------- */
export function CalendarPanel({ date, today, onPick }: { date: string; today: string; onPick: (d: string) => void }) {
  const [off, setOff] = useState(0)
  const data = useStore()
  const base = parseKey(today), a = new Date(base.getFullYear(), base.getMonth() + off, 1)
  const y = a.getFullYear(), m = a.getMonth(), lead = (a.getDay() + 6) % 7, len = new Date(y, m + 1, 0).getDate()
  const days = Array.from({ length: Math.ceil((lead + len) / 7) * 7 }, (_, k) => dateKey(new Date(y, m, k - lead + 1)))
  const weekend = data.settings.weekendDays.includes(parseKey(date).getDay())
  const note = feastOn(date) ?? (date <= today && hasRecords(data, date) ? `${statsFor(data, date).stats.pct}% finished` : weekend ? 'weekend plan' : 'weekday plan')
  const arrow = (d: 1 | -1) => <button aria-label={d < 0 ? 'Previous month' : 'Next month'} onClick={() => setOff(o => o + d)} className="w-11 h-10 grid place-items-center"><span className="size-[30px] rounded-full bg-success text-[#04260b] grid place-items-center">{d < 0 ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}</span></button>
  return (
    <Panel bank="cal" icon={<CalendarDays size={17} />} title="Calendar" right={<span className="h-9 px-3.5 rounded-full bg-white/10 text-[13px] font-semibold grid place-items-center whitespace-nowrap">{countdown(base)}</span>}>
      <div className="rounded-[18px] border border-white/10 p-3" style={{ background: 'linear-gradient(140deg,rgb(255 255 255/.13),rgb(255 255 255/.03))' }}>
        <div className="flex items-center justify-between mb-1.5 text-[15px]">{arrow(-1)}{a.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}{arrow(1)}</div>
        <div className="grid grid-cols-7 text-center text-sm gap-y-0.5 tabular-nums">
          {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => <span key={d} className="text-[13px] text-ink-2 pb-1">{d}</span>)}
          {days.map((d, k) => {
            const x = inChristmasWeek(d), n = Number(d.slice(8)), sel = d === date, t = d === today
            return (
              <button key={d} onClick={() => onPick(d)} aria-label={prettyDate(d)} aria-pressed={sel}
                className={`relative h-10 lg:h-[34px] ${Number(d.slice(5, 7)) !== m + 1 ? 'text-[#77736f]' : ''} ${x ? `bg-success/20 ${n === 24 || k % 7 === 0 ? 'rounded-l-full' : ''} ${n === 31 || k % 7 === 6 ? 'rounded-r-full' : ''}` : ''}`}>
                <span className={`mx-auto grid place-items-center size-8 rounded-full ${t ? 'bg-success !text-[#04260b] font-semibold' : ''} ${sel ? 'ring-[1.6px] ring-[#eeedea]' : ''}`}>{n}</span>
              </button>
            )
          })}
        </div>
        <p className="text-sm text-ink-2 mt-2 px-1.5">{weekdayShort(date)} {prettyDate(date)}: {note}</p>
      </div>
    </Panel>
  )
}

/* ---------- week, as tubes filled with snow ---------- */
export function WeekPanel({ today }: { today: string }) {
  const data = useStore()
  const [sel, setSel] = useState(6)
  const days = useMemo(() => Array.from({ length: 7 }, (_, k) => {
    const d = addDays(today, k - 6), prev = addDays(d, -7), s = statsFor(data, d).stats, has = d === today || hasRecords(data, d)
    return { d, pct: has ? s.pct : 0, has, s, delta: has && d !== today && hasRecords(data, prev) ? s.pct - statsFor(data, prev).stats.pct : null }
  }), [data, today])
  const x = days[sel]
  return (
    <Panel bank="week" icon={<BarChart3 size={17} />} title="This week">
      <div className="flex h-[208px] pt-1.5 gap-[clamp(8px,1.6vw,20px)]">
        {days.map((b, k) => (
          <button key={b.d} aria-pressed={k === sel} onClick={() => setSel(k)} aria-label={`${weekdayLong(b.d)}: ${b.has ? `${b.pct}%` : 'nothing recorded'}`} className={`flex-1 min-w-0 flex flex-col items-center gap-2 text-sm ${k === sel ? 'font-semibold' : 'text-ink-2'}`}>
            <Tube pct={b.pct} empty={!b.has} label={`${b.pct}%`} color={b.d === today ? '#8fa8ff' : (b.delta ?? 0) < 0 ? '#ff6420' : '#4bdc63'} on={k === sel} />
            {b.d === today ? 'Now' : weekdayShort(b.d)}
          </button>
        ))}
      </div>
      <p className="text-sm text-ink-2 mt-2.5 min-h-10 lg:min-h-0">
        {!x.has ? `${weekdayLong(x.d)}: nothing recorded` : x.d === today ? `Today so far: ${x.s.done} of ${x.s.eligible} blocks finished`
          : `${weekdayLong(x.d)}: ${x.s.done} of ${x.s.eligible} blocks finished${x.delta === null ? '' : x.delta === 0 ? ', same as last week' : `, ${Math.abs(x.delta)} points ${x.delta < 0 ? 'down' : 'up'} on last week`}`}
      </p>
    </Panel>
  )
}

export function Tube({ pct, label, color, on, empty }: { pct: number; label?: string; color: string; on?: boolean; empty?: boolean }) {
  const h = `${empty ? 0 : Math.max(7, Math.min(100, pct))}%`
  return (
    <span className="relative flex-1 w-full max-w-[46px] rounded-full" style={{ background: 'linear-gradient(90deg,rgb(255 255 255/.17),rgb(255 255 255/.07) 40%,rgb(255 255 255/.14))', boxShadow: `inset 0 0 0 ${on ? '1.6px #eeedea' : '1px rgb(255 255 255/.1)'}` }}>
      <span className="absolute inset-0 rounded-full overflow-hidden">
        <motion.span className="snowfill absolute -inset-x-1 bottom-0" style={{ borderRadius: '58% 42% 0 0/11px 8px 0 0' }} initial={{ height: 0 }} animate={{ height: h }} transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }} />
      </span>
      {!empty && label && <motion.span className="absolute left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[13px] font-semibold text-[#0d1408] whitespace-nowrap" style={{ background: color }} initial={{ bottom: 0 }} animate={{ bottom: `calc(${h} - 14px)` }} transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }}>{label}</motion.span>}
    </span>
  )
}

/* ---------- timeline ---------- */
const TONE: Record<Category, [string, string]> = {
  Development: ['#ff6420', '#240b00'], Business: ['#ff6420', '#240b00'], Education: ['#4bdc63', '#04260b'], Fitness: ['#4bdc63', '#04260b'], Reflection: ['#4bdc63', '#04260b'],
  Personal: ['#8fa8ff', '#0b1440'], Reading: ['#8fa8ff', '#0b1440'], Mindset: ['#8fa8ff', '#0b1440'], Research: ['#8fa8ff', '#0b1440'],
  Trading: ['#3c5878', '#ffffff'], Content: ['#3c5878', '#ffffff'], Recovery: ['#3c5878', '#ffffff'], Other: ['#3c5878', '#ffffff'],
}
const PX = 118
export function TimelinePanel({ items, now, isToday, onOpen }: { items: ActivityInstance[]; now: Date; isToday: boolean; onOpen: (i: ActivityInstance) => void }) {
  const list = items.filter(i => i.end && i.status !== 'moved')
  const from = Math.min(5, ...list.map(i => Math.floor(i.startMin / 60))), to = Math.max(22, ...list.map(i => Math.ceil(i.endMin / 60)))
  const x = (min: number) => (min / 60 - from) * PX + 14
  const nm = now.getHours() * 60 + now.getMinutes(), N = isToday ? Math.max(from * 60, Math.min(to * 60, nm)) : items[0] && items[0].date > dateKey(now) ? from * 60 : to * 60
  const ends: number[] = []
  const bars = list.map(i => {
    const w = Math.max(10, x(i.endMin) - x(i.startMin) - 4), done = i.status === 'done', need = i.title.length * 8 + 30 + (done ? 22 : 0), sm = w < need, L = x(i.startMin)
    let r = 0; while (r < 5 && ends[r] > L) r++
    ends[r] = L + (sm ? w + need : w) + 6
    return { i, w, sm, L, r, done }
  })
  const rows = Math.max(4, ends.length), H = 26 + rows * 46 + 30
  const box = useRef<HTMLDivElement>(null)
  const toNow = (smooth = true) => box.current?.scrollTo({ left: x(N) - box.current.clientWidth * 0.4, behavior: smooth ? 'smooth' : 'auto' })
  useEffect(() => { toNow(false) }, [isToday]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Panel bank="line" icon={<Clock size={17} />} title="Timeline" right={isToday ? <button onClick={() => toNow()} className="h-9 px-4 rounded-full bg-white/10 text-sm font-semibold whitespace-nowrap">Go to now</button> : undefined}>
      <div ref={box} className="overflow-x-auto no-scrollbar -mx-2">
        <div className="relative" style={{ width: x(to * 60) + 60, height: H }}>
          {bars.map(({ i, w, sm, L, r, done }) => {
            const c = TONE[i.category] ?? TONE.Other, cut = Math.max(0, Math.min(100, ((N - i.startMin) / (i.endMin - i.startMin)) * 100))
            const bg = `linear-gradient(90deg,${c[0]} ${cut}%,#eeedea ${cut}%)`
            return (
              <button key={i.key} onClick={() => onOpen(i)} aria-label={`${i.title}, ${fmtRange(i.start, i.end)}${done ? ', done' : ''}`} className="absolute h-[38px] flex items-center text-sm font-semibold whitespace-nowrap" style={{ left: L, top: 26 + r * 46 }}>
                <span className="h-full rounded-full flex items-center gap-1.5 px-3.5 overflow-hidden" style={{ width: w, background: bg, color: cut > 40 ? c[1] : '#191818', padding: sm ? 0 : undefined }}>{!sm && <>{done && <Check size={15} strokeWidth={3} />}{i.title}</>}</span>
                {sm && <span className="pl-2 flex items-center gap-1.5">{done && <Check size={15} strokeWidth={3} className="text-success" />}{i.title}</span>}
              </button>
            )
          })}
          {isToday && <span className="absolute w-0.5 bg-[#ff6420] pointer-events-none" style={{ left: x(N), top: 4, bottom: 26 }}><span className="absolute -left-[7px] -top-[3px] size-4 rounded-full" style={{ background: 'radial-gradient(#ff6420 0 35%,#2a1005 38% 55%,#ff6420 58%)' }} /></span>}
          {Array.from({ length: to - from + 1 }, (_, k) => <span key={k} className="absolute bottom-0 -translate-x-1/2 text-[13px] text-ink-2 whitespace-nowrap" style={{ left: x((from + k) * 60) }}>{fmt12(`${pad(from + k)}:00`).replace(':00', '')}</span>)}
        </div>
      </div>
    </Panel>
  )
}

/* ---------- quick add ---------- */
export function QuickAdd({ hero }: { hero?: boolean }) {
  const [v, setV] = useState('')
  const [log, setLog] = useState<[string, boolean][]>([])
  const addExtra = useStore(s => s.addExtra)
  const now = useNow(60000), today = dateKey(now)
  const { items } = useDay(today, now)
  const next = items.find(i => i.status === 'active') ?? items.find(i => i.status === 'upcoming')
  const first = next ? `${next.status === 'active' ? 'Now' : 'Up next'}: ${next.title}, ${fmtRange(next.start, next.end)}.` : 'Nothing left today. Add something for tomorrow?'
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { const e = end.current; if (e) e.scrollTop = e.scrollHeight }, [log])
  const send = () => {
    const text = v.trim(); if (!text) return
    const b = parseQuickAdd(text)
    if (b) addExtra(b)
    setLog(l => [...l.slice(-5), [text, true], [b ? `Added “${b.title}” ${b.date === today ? `at ${fmt12(b.start)}, with a new bulb on the string.` : `for ${weekdayLong(b.date)} at ${fmt12(b.start)}.`}` : 'That time does not exist. Try 4pm or 16:30.', false]])
    if (b) setV('')
  }
  return (
    <section data-snow={hero ? 17 : 15} data-hero={hero || undefined} data-bank="add" className="glass rounded-[24px] p-4">
      <h2 className="text-[17px] font-semibold mt-1 mb-3">Quick add</h2>
      <div ref={end} role="log" className="flex flex-col gap-2 max-h-40 overflow-y-auto no-scrollbar mb-3 text-sm">
        {([[first, false], ...log] as [string, boolean][]).map(([t, me], i) => (
          <p key={i} className={`max-w-[88%] px-3.5 py-2 break-words ${me ? 'self-end bg-success text-[#04260b] rounded-[16px_16px_4px_16px]' : 'self-start bg-[#eeedea] text-[#1c1b1b] rounded-[4px_16px_16px_16px]'}`}>{t}</p>
        ))}
      </div>
      <form onSubmit={e => { e.preventDefault(); send() }} className="flex gap-1.5 bg-white/8 rounded-full p-1">
        <input value={v} onChange={e => setV(e.target.value)} maxLength={80} aria-label="New block, with a time" placeholder="Call the café 4pm" className="flex-1 min-w-0 bg-transparent outline-none text-base pl-3.5 h-10 placeholder:text-ink-3" />
        <button aria-label="Add block" className="size-10 rounded-full bg-success text-[#04260b] grid place-items-center shrink-0"><ArrowUp size={19} /></button>
      </form>
    </section>
  )
}
