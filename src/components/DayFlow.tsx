import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, CalendarPlus, Check, Lock, Moon, Scissors, Undo2, X, Zap } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Field, Pill, Section, Sheet } from './ui'
import { behindBy, committed, energyProfile, isBestTime, replanDay, slotDeadline, suggestSwap, targetBlockFor, type ReplanLine } from '../lib/dayflow'
import { sum, targets } from '../lib/health'
import { energyByHour, followUpsDue } from '../lib/insightsPlus'
import { templateFor } from '../lib/schedule'
import { goodNight } from '../lib/sleepWeb'
import { addDays, dateKey, diffDays, fmt12, fmtDur, prettyDate, toMin, uid, weekdayShort } from '../lib/time'
import type { ActivityInstance, Deadline } from '../lib/types'
import { hasReplanUndo, useStore } from '../store/useStore'
import { useDeepLink } from '../store/deeplink'
import { GemReveal } from './LifePlus'

const nowM = (d = new Date()) => d.getHours() * 60 + d.getMinutes()
const lsGet = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const lsSet = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private mode */ } }

/* ================= 1 · Re-plan ================= */

export function LateBanner({ items, now }: { items: ActivityInstance[]; now: Date }) {
  const started = useStore(s => s.blockStarts)
  const [open, setOpen] = useState(false)
  const [undo, setUndo] = useState(false)
  const b = behindBy(items, nowM(now), started)
  const undoReplan = useStore(s => s.undoReplan)
  return (
    <>
      <AnimatePresence>
        {b.min >= 10 && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }}
            className="rounded-[20px] p-3.5 border border-danger/40" style={{ background: 'linear-gradient(135deg,#ff8a8a26,#ffd27a12)' }}>
            <div className="flex items-center justify-between gap-2">
              <b className="text-[13px] text-danger">⏱ Running {fmtDur(b.min)} behind</b>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-danger/15 text-danger shrink-0">{b.item?.title}</span>
            </div>
            <div className="text-[11px] text-ink-2 mt-0.5">“{b.item?.title}” should have started at {fmt12(b.item!.start)}.</div>
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => setOpen(true)} className="w-full h-10 mt-2.5 rounded-full font-extrabold text-[13px] text-[#191818] flex items-center justify-center gap-1.5"
              style={{ background: 'linear-gradient(90deg,#ff8a44,#e0432a)' }}><Zap size={15} fill="currentColor" /> Re-plan my day</motion.button>
          </motion.div>
        )}
      </AnimatePresence>
      {undo && hasReplanUndo() && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-[16px] px-3.5 py-2.5 flex items-center gap-2 text-[12px]">
          <Check size={15} className="text-success" /><span className="flex-1 font-semibold">Day re-planned</span>
          <button onClick={() => { undoReplan(); setUndo(false) }} className="flex items-center gap-1 text-lavender font-bold"><Undo2 size={13} /> Undo</button>
        </motion.div>
      )}
      <ReplanSheet open={open} items={items} onClose={() => setOpen(false)} onApplied={() => { setOpen(false); setUndo(true) }} />
    </>
  )
}

export function ReplanSheet({ open, items, onClose, onApplied }: { open: boolean; items: ActivityInstance[]; onClose: () => void; onApplied: () => void }) {
  const started = useStore(s => s.blockStarts)
  const apply = useStore(s => s.applyReplan)
  const plan = useMemo(() => (open ? replanDay(items, nowM(), started) : null), [open, items, started])
  if (!plan) return <Sheet open={false} onClose={onClose} title="">{null}</Sheet>
  const shown = plan.lines.filter(l => l.kind !== 'same')
  const icon = (l: ReplanLine) => l.kind === 'fixed' ? <Lock size={13} className="text-ink-3" /> : l.kind === 'shrunk' ? <Scissors size={13} className="text-warning" /> : l.kind === 'tomorrow' ? <CalendarPlus size={13} className="text-danger" /> : <ArrowRight size={13} className="text-lavender" />
  return (
    <Sheet open={open} onClose={onClose} title="Re-plan my day">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-[11px] text-ink-2">Fixed blocks stay put. Flexible ones shrink first.</div>
          <span className="text-[10px] font-extrabold px-2 py-1 rounded-full bg-success/12 text-success shrink-0">ends {fmt12(plan.endsAt)} ✓</span>
        </div>
        {plan.changed === 0 ? <div className="glass rounded-[16px] p-3 text-sm text-ink-2">Everything still fits — nothing needs to move.</div> : (
          <div className="glass rounded-[18px] px-3 py-1">
            {shown.map((l, i) => {
              const dur0 = l.item.endMin - l.item.startMin, dur = l.end ? toMin(l.end) - toMin(l.start) : 0
              return (
                <motion.div key={l.item.key} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                  className={`grid grid-cols-[18px_1fr_auto] gap-2 items-center py-2 text-[12px] ${i < shown.length - 1 ? 'border-b border-white/[.06]' : ''}`}>
                  {icon(l)}
                  <div className="min-w-0"><b className="font-extrabold">{l.item.title}</b>{' '}
                    {l.kind === 'fixed' && <span className="text-ink-3">protected</span>}
                    {l.kind === 'shrunk' && <span className="text-warning">{fmtDur(dur0)} → {fmtDur(dur)}</span>}
                    {l.kind === 'tomorrow' && <span className="text-danger">moved to tomorrow</span>}
                  </div>
                  <span className="text-right whitespace-nowrap">{l.kind === 'tomorrow' ? '—' : <>{(l.kind === 'moved' || l.kind === 'shrunk') && l.item.start !== l.start && <span className="text-ink-3 line-through text-[10.5px] mr-1">{fmt12(l.item.start)}</span>}{fmt12(l.start)}</>}</span>
                </motion.div>
              )
            })}
          </div>
        )}
        <div className="flex gap-2">
          <Pill className="flex-1 h-11" onClick={onClose}>Cancel</Pill>
          <Pill variant="white" className="flex-[1.6] h-11" disabled={!plan.changed} onClick={() => {
            const changes = plan.lines.filter(l => l.kind === 'moved' || l.kind === 'shrunk').map(l => ({ item: l.item, start: l.start, end: l.end }))
            apply(l0(items), changes, plan.lines.filter(l => l.kind === 'tomorrow').map(l => l.item))
            navigator.vibrate?.([20, 40, 20]); onApplied()
          }}>Apply new plan</Pill>
        </div>
        <div className="text-[10px] text-ink-3 text-center">You can undo right after, or reset the day from the timetable.</div>
      </div>
    </Sheet>
  )
}
const l0 = (items: ActivityInstance[]) => items[0]?.date ?? dateKey()

/* ================= 2 · Morning briefing ================= */

export function MorningBriefing() {
  const today = dateKey()
  const data = useStore()
  const setPriorities = useStore(s => s.setPriorities)
  const h = new Date().getHours()
  const [show, setShow] = useState(() => h >= 5 && h < 12 && lsGet('kairo-brief') !== today)
  const [draft, setDraft] = useState<string[]>(() => [0, 1, 2].map(i => data.priorities[today]?.[i] ?? ''))
  if (!show) return null
  const close = () => { lsSet('kairo-brief', today); if (draft.some(Boolean)) setPriorities(today, draft.map(x => x.trim())); setShow(false) }
  const sleep = data.sleeps.find(s => s.date === today)
  const t = targets(data.healthProfile)
  const fu = followUpsDue(data).length
  const carried = data.extras.filter(e => e.date === today && e.carriedFrom).length
  const tpl = templateFor(today, data.templates, data.settings.weekendDays)
  const first = tpl.blocks.filter(b => b.end && toMin(b.start) >= nowM()).sort((a, b) => toMin(a.start) - toMin(b.start))[0]
  const chunks = data.deadlines.filter(d => !d.done).flatMap(d => d.chunks.filter(c => c.date === today && !c.done).map(c => ({ d, c })))
  return createPortal(
    <motion.div data-cover className="fixed inset-0 z-[57] bg-[#0b0a0a] overflow-y-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="mx-auto max-w-[480px] px-4 pt-[max(16px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))] min-h-full flex flex-col">
        <div className="relative h-[140px] rounded-[24px] overflow-hidden" style={{ background: 'linear-gradient(180deg,#3e3c3b,#e9876f 125%)' }}>
          <motion.div className="absolute left-1/2 -bottom-12 size-[120px] -ml-[60px] rounded-full" style={{ background: 'radial-gradient(circle,#ffe0a8,#ff7a38 60%,#ff5a4500 72%)' }}
            initial={{ y: 50 }} animate={{ y: 0 }} transition={{ duration: 2.2, ease: [0.2, 0.8, 0.2, 1] }} />
          <div className="absolute left-4 top-3.5"><div className="text-[10px] font-extrabold tracking-[.13em] text-white/70 uppercase">{weekdayShort(today)} · {prettyDate(today)}</div><div className="text-[22px] font-extrabold tracking-tight">Rise &amp; grind ☀️</div></div>
          <button onClick={close} aria-label="Close" className="absolute right-3 top-3 size-8 rounded-full bg-black/30 grid place-items-center"><X size={15} /></button>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-3">
          {[[sleep ? String(sleep.score) : '—', sleep ? `SLEEP · ${fmtDur(sleep.asleepMin)}` : 'SLEEP · not logged', '#8fa8ff'],
            [t ? t.kcal.toLocaleString('en-IN') : '—', t ? `KCAL · ${t.protein} g protein` : 'KCAL · set body stats', '#ff7a38'],
            [String(fu), 'CLIENT FOLLOW-UPS', '#4bdc63'], [String(carried + chunks.length), carried ? 'CARRIED + DEADLINE WORK' : 'DEADLINE CHUNKS TODAY', '#ffd27a']].map(([v, l, c], i) => (
            <motion.div key={l} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.07 }} className="rounded-[16px] p-2.5 bg-white/[.04] border border-white/10">
              <b className="block text-[20px] tracking-tight" style={{ color: c }}>{v}</b><span className="text-[9.5px] font-bold text-ink-2">{l}</span>
            </motion.div>
          ))}
        </div>
        <div className="label !text-ink-3 !text-[10px] mt-4">Today's top 3</div>
        <div className="space-y-1.5 mt-1.5">
          {draft.map((v, i) => (
            <label key={i} className="flex items-center gap-2.5 rounded-[14px] bg-white/[.04] border border-white/[.07] px-3 h-11">
              <span className="size-5 rounded-full grid place-items-center text-[10px] font-black bg-peach/20 text-peach shrink-0">{i + 1}</span>
              <input value={v} onChange={e => setDraft(d => d.map((x, j) => (j === i ? e.target.value : x)))} placeholder="What matters most?" className="bg-transparent outline-none flex-1 text-[13px] font-semibold" />
            </label>
          ))}
        </div>
        {chunks.length > 0 && <div className="glass rounded-[14px] px-3 py-2 mt-2 text-[11px] text-ink-2">📚 {chunks.map(x => `${x.d.title} · ${fmtDur(x.c.min)}`).join(' · ')}</div>}
        {first && <div className="glass rounded-[14px] px-3 py-2 mt-2 text-[11px] text-ink-2">📌 First block: <b className="text-ink">{first.title} {fmt12(first.start)}</b></div>}
        <div className="flex-1" />
        <motion.button whileTap={{ scale: 0.97 }} onClick={close} className="w-full h-12 mt-4 rounded-full font-extrabold text-[#191818]" style={{ background: 'linear-gradient(90deg,#ff8a44,#e0432a)' }}>Start my day →</motion.button>
      </div>
    </motion.div>,
    document.body,
  )
}

/* ================= 2 · Evening shutdown ================= */

export function ShutdownCard({ items }: { items: ActivityInstance[] }) {
  const today = dateKey()
  const done = useStore(s => !!s.shutdowns[today])
  const [open, setOpen] = useState(false)
  const [gem, setGem] = useState(false)
  const dl = useDeepLink()
  useEffect(() => { if (dl.shutdown) { setOpen(true); dl.clear('shutdown') } }, [dl])
  if (gem) return <GemReveal date={today} onClose={() => setGem(false)} />
  if (new Date().getHours() < 21 && !open) return null
  if (done && !open) return null
  return (
    <>
      <motion.button initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} whileTap={{ scale: 0.98 }} onClick={() => setOpen(true)}
        className="w-full text-left rounded-[22px] p-4 flex items-center gap-3" style={{ background: 'linear-gradient(140deg,#353332,#1a1817)', border: '1px solid rgb(238 237 234 / .3)' }}>
        <div className="size-11 rounded-2xl grid place-items-center bg-lavender/15 shrink-0"><Moon size={20} className="text-lavender" /></div>
        <div className="flex-1"><div className="text-sm font-bold">Shut down the day</div><div className="text-[11px] text-ink-2">2 minutes · wrap up, plan tomorrow, good night</div></div>
        <ArrowRight size={16} className="text-lavender" />
      </motion.button>
      {open && <ShutdownFlow items={items} onClose={finished => { setOpen(false); if (finished) setGem(true) }} />}
    </>
  )
}

function ShutdownFlow({ items, onClose }: { items: ActivityInstance[]; onClose: (finished?: boolean) => void }) {
  const today = dateKey(), tomorrow = addDays(today, 1)
  const data = useStore()
  const setPriorities = useStore(s => s.setPriorities)
  const saveShutdown = useStore(s => s.saveShutdown)
  const moveToDate = useStore(s => s.moveToDate)
  const [step, setStep] = useState(0)
  const pr = (data.priorities[today] ?? []).filter(Boolean)
  const [ticks, setTicks] = useState<Record<string, boolean>>({})
  // Only one-off tasks can be pushed — timetable blocks repeat tomorrow anyway.
  const unfinished = items.filter(i => i.extra && !i.completion && i.end).slice(-4)
  const [push, setPush] = useState<Record<string, boolean>>(() => Object.fromEntries(unfinished.map(i => [i.key, true])))
  const carriedPr = pr.filter((_, i) => !ticks[`p${i}`])
  const hadTomorrow = (data.priorities[tomorrow] ?? []).some(Boolean)
  const [tom, setTom] = useState<string[]>(() => [0, 1, 2].map(i => (data.priorities[tomorrow] ?? [])[i] ?? ''))
  const [line, setLine] = useState(data.shutdowns[today]?.line ?? '')
  const done = items.filter(i => i.status === 'done').length, elig = items.filter(i => i.status !== 'moved').length
  const pct = elig ? Math.round((done / elig) * 100) : 0
  const focus = data.focusSessions.filter(f => f.date === today).reduce((a, f) => a + f.actualMinutes, 0)
  const kcal = Math.round(sum(data.meals.filter(m => m.date === today)).kcal)
  const calls = data.sales[today]?.calls ?? 0
  const C = 2 * Math.PI * 31
  const next = () => {
    // Unfinished top-3 carry into tomorrow (unless tomorrow was already planned).
    if (step === 0 && !hadTomorrow) setTom([0, 1, 2].map(i => carriedPr[i] ?? ''))
    if (step < 2) return setStep(step + 1)
    for (const i of unfinished) if (push[i.key]) moveToDate(i, tomorrow)
    setPriorities(tomorrow, tom.map(x => x.trim()))
    saveShutdown({ date: today, line: line.trim(), at: Date.now() })
    goodNight(); navigator.vibrate?.([20, 40, 20]); onClose(true)
  }
  return createPortal(
    <motion.div data-cover className="fixed inset-0 z-[57] overflow-y-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      style={{ background: 'radial-gradient(120% 50% at 50% -5%,#353332,transparent 60%),#100e0d' }}>
      {Array.from({ length: 14 }, (_, i) => <motion.i key={i} className="absolute size-[2px] rounded-full bg-white" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 40}%` }} animate={{ opacity: [0.2, 1, 0.2] }} transition={{ duration: 2 + (i % 3), repeat: Infinity, delay: i * 0.2 }} />)}
      <div className="relative mx-auto max-w-[480px] px-4 pt-[max(18px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))] min-h-full flex flex-col">
        <div className="flex items-start justify-between">
          <div><div className="text-[10px] font-extrabold tracking-[.13em] text-ink-3 uppercase">Shutdown · step {step + 1} of 3</div>
            <div className="text-[22px] font-extrabold tracking-tight">{['How did today go?', 'Set up tomorrow', 'One line about today'][step]}</div></div>
          <button onClick={() => onClose()} aria-label="Close" className="size-9 rounded-full glass grid place-items-center"><X size={16} /></button>
        </div>
        <div className="flex gap-1 justify-center mt-3">{[0, 1, 2].map(i => <motion.i key={i} className="h-1 rounded-full" animate={{ width: i === step ? 28 : 16, background: i <= step ? '#eeedea' : '#ffffff1a' }} />)}</div>
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }} className="mt-4 flex-1">
            {step === 0 && (
              <>
                <div className="flex items-center gap-3">
                  <div className="relative size-[80px]">
                    <svg viewBox="0 0 76 76" className="size-full -rotate-90"><circle cx="38" cy="38" r="31" fill="none" stroke="#ffffff12" strokeWidth="8" />
                      <motion.circle cx="38" cy="38" r="31" fill="none" stroke="#4bdc63" strokeWidth="8" strokeLinecap="round" strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - pct / 100) }} transition={{ duration: 1.4 }} /></svg>
                    <b className="absolute inset-0 grid place-items-center text-[18px]">{pct}%</b>
                  </div>
                  <div className="text-[11.5px] text-ink-2"><b className="text-ink text-[14px] block">{done} of {elig} blocks</b>Focus {fmtDur(focus)} · {calls} calls · {kcal.toLocaleString('en-IN')} kcal</div>
                </div>
                {pr.length > 0 && <div className="label !text-ink-3 !text-[10px] mt-5 mb-1.5">Today's top 3 · tick what got done</div>}
                <div className="space-y-1.5">
                  {pr.map((p, i) => (
                    <button key={i} onClick={() => setTicks(t => ({ ...t, [`p${i}`]: !t[`p${i}`] }))} className="w-full flex items-center gap-2.5 rounded-[14px] bg-white/[.04] border border-white/[.07] px-3 h-11 text-left text-[13px] font-semibold">
                      <span className={`size-5 rounded-md grid place-items-center ${ticks[`p${i}`] ? 'bg-success text-[#0a2a1c]' : 'border-[1.5px] border-white/25'}`}>{ticks[`p${i}`] && <Check size={13} strokeWidth={3} />}</span>
                      <span className="flex-1">{p}</span>{!ticks[`p${i}`] && <span className="text-[9.5px] font-extrabold px-2 py-0.5 rounded-full bg-lavender/15 text-lavender">→ tomorrow</span>}
                    </button>
                  ))}
                </div>
                {unfinished.length > 0 && <div className="label !text-ink-3 !text-[10px] mt-4 mb-1.5">Unfinished one-off tasks · push to tomorrow?</div>}
                <div className="space-y-1.5">
                  {unfinished.map(i => (
                    <button key={i.key} onClick={() => setPush(p => ({ ...p, [i.key]: !p[i.key] }))} className="w-full flex items-center gap-2.5 rounded-[14px] bg-white/[.04] border border-white/[.07] px-3 h-11 text-left text-[12.5px] font-semibold">
                      <span className="flex-1 truncate">{i.title}</span>
                      <span className={`text-[9.5px] font-extrabold px-2 py-0.5 rounded-full ${push[i.key] ? 'bg-lavender/15 text-lavender' : 'bg-white/[.06] text-ink-3'}`}>{push[i.key] ? '→ tomorrow' : 'leave'}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            {step === 1 && (
              <>
                <div className="label !text-ink-3 !text-[10px] mb-1.5">Tomorrow's top 3</div>
                <div className="space-y-1.5">
                  {tom.map((v, i) => (
                    <label key={i} className="flex items-center gap-2.5 rounded-[14px] bg-white/[.04] border border-white/[.07] px-3 h-11">
                      <span className="size-5 rounded-full grid place-items-center text-[10px] font-black bg-peach/20 text-peach shrink-0">{i + 1}</span>
                      <input value={v} onChange={e => setTom(d => d.map((x, j) => (j === i ? e.target.value : x)))} placeholder="Add a priority…" className="bg-transparent outline-none flex-1 text-[13px] font-semibold" />
                      {v && carriedPr.includes(v) && <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-lavender/15 text-lavender">carried</span>}
                    </label>
                  ))}
                </div>
              </>
            )}
            {step === 2 && (
              <>
                <textarea autoFocus rows={4} value={line} onChange={e => setLine(e.target.value)} placeholder="Shipped the feature, calls went well. Need to sleep earlier."
                  className="w-full rounded-[16px] bg-white/[.05] border border-white/10 p-3 text-[13.5px] outline-none resize-none" />
                <div className="glass rounded-[14px] px-3 py-2.5 mt-3 flex items-center gap-2 text-[11.5px] text-ink-2"><Moon size={15} className="text-lavender" /> Finishing logs your bedtime (same as the Good-night tap).</div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
        <div className="flex gap-2 pt-4">
          {step > 0 && <Pill className="flex-1 h-12" onClick={() => setStep(step - 1)}>← Back</Pill>}
          <motion.button whileTap={{ scale: 0.97 }} onClick={next} className="flex-[1.6] h-12 rounded-full font-extrabold text-[#191818]" style={{ background: 'linear-gradient(90deg,#eeedea,#ff7a38)' }}>
            {step === 0 ? 'Next: plan tomorrow →' : step === 1 ? 'Next: one line →' : 'Done · Good night 🌙'}
          </motion.button>
        </div>
      </div>
    </motion.div>,
    document.body,
  )
}

/* ================= 5 · Energy swap ================= */

export function useEnergyProfile() {
  const energy = useStore(s => s.energy)
  return useMemo(() => energyProfile(energyByHour({ energy } as Parameters<typeof energyByHour>[0], 28).rows), [energy])
}

export function EnergySwapCard({ items, now }: { items: ActivityInstance[]; now: Date }) {
  const today = dateKey(now)
  const dismissed = useStore(s => !!s.swapDismissed[today])
  const dismiss = useStore(s => s.dismissSwap)
  const reschedule = useStore(s => s.reschedule)
  const p = useEnergyProfile()
  const s = useMemo(() => (dismissed ? null : suggestSwap(items, p, nowM(now))), [dismissed, items, p, now])
  if (!s) return null
  const hr = (m: number) => fmt12(`${String(Math.floor(m / 60)).padStart(2, '0')}:00`).replace(':00', '')
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-[20px] p-3.5 border border-lavender/25" style={{ background: 'linear-gradient(150deg,#2f2d2c,#1d1b1a)' }}>
      <b className="text-[13px] text-lavender">💡 Swap suggestion</b>
      <div className="text-[11.5px] text-ink-2 mt-0.5">You focus best around {p.peakHours.slice(0, 2).sort((a, b) => a - b).map(h => hr(h * 60)).join(' & ')}. {s.deep.title} sits in a lower-energy slot.</div>
      <div className="flex items-center gap-2 mt-2.5 text-[11.5px] font-extrabold">
        <div className="glass rounded-[12px] px-2.5 py-1.5 flex-1 min-w-0"><div className="truncate">{s.deep.title}</div><div className="text-[10px] text-ink-3">{fmt12(s.deep.start)} → {fmt12(s.light.start)}</div></div>
        <span className="text-lg">⇄</span>
        <div className="glass rounded-[12px] px-2.5 py-1.5 flex-1 min-w-0"><div className="truncate">{s.light.title}</div><div className="text-[10px] text-ink-3">{fmt12(s.light.start)} → {fmt12(s.deep.start)}</div></div>
      </div>
      <div className="flex gap-2 mt-2.5">
        <motion.button whileTap={{ scale: 0.96 }} onClick={() => { reschedule(s.deep, s.light.start, s.light.end); reschedule(s.light, s.deep.start, s.deep.end); dismiss(today); navigator.vibrate?.(20) }}
          className="flex-1 h-9 rounded-full font-extrabold text-[12px] text-[#191818]" style={{ background: 'linear-gradient(90deg,#eeedea,#ff7a38)' }}>Swap them</motion.button>
        <Pill className="h-9 text-[12px]" onClick={() => dismiss(today)}>Not now</Pill>
      </div>
    </motion.div>
  )
}

/** "⚡ BEST TIME" badge for deep-work blocks in your peak hours. */
export function BestTimeBadge({ item }: { item: ActivityInstance }) {
  const p = useEnergyProfile()
  if (!isBestTime(item, p)) return null
  return <span className="ml-1.5 text-[8.5px] font-black px-1.5 py-0.5 rounded-full bg-success/15 text-success align-middle whitespace-nowrap">⚡ BEST TIME</span>
}

/* ================= 6 · Deadlines ================= */

export function useCapacity() {
  const templates = useStore(s => s.templates)
  const weekend = useStore(s => s.settings.weekendDays)
  const deadlines = useStore(s => s.deadlines)
  return (target: Deadline['target'], exceptId?: string) => (date: string) => {
    const b = targetBlockFor(target, templateFor(date, templates, weekend).blocks)
    if (!b?.end) return 0
    return Math.max(0, toMin(b.end) - toMin(b.start) - committed(deadlines, target, date, exceptId))
  }
}

export function DeadlinesCard() {
  const today = dateKey()
  const deadlines = useStore(s => s.deadlines)
  const save = useStore(s => s.save)
  const [edit, setEdit] = useState<Deadline | 'new' | null>(null)
  const active = deadlines.filter(d => !d.done).sort((a, b) => a.due.localeCompare(b.due))
  const todays = active.flatMap(d => d.chunks.map((c, idx) => ({ d, c, idx })).filter(x => x.c.date === today))
  const missed = active.filter(d => d.chunks.some(c => c.date < today && !c.done))
  return (
    <Section title={`Deadlines${active.length ? ` · ${active.length}` : ''}`} right={<button onClick={() => setEdit('new')} className="text-xs font-semibold text-lavender">+ Deadline</button>}>
      <div className="space-y-2">
        {todays.map(({ d, c, idx }) => (
          <motion.button key={d.id + idx} whileTap={{ scale: 0.98 }} onClick={() => save('deadlines', { ...d, chunks: d.chunks.map((x, j) => (j === idx ? { ...x, done: !x.done } : x)) })}
            className="w-full glass rounded-[18px] px-3.5 py-2.5 flex items-center gap-3 text-left">
            <span className={`size-6 rounded-lg grid place-items-center shrink-0 ${c.done ? 'bg-success text-[#0a2a1c]' : 'border-[1.5px] border-lavender/50'}`}>{c.done && <Check size={14} strokeWidth={3} />}</span>
            <div className="flex-1 min-w-0"><div className={`text-sm font-bold truncate ${c.done ? 'line-through text-ink-3' : ''}`}>{d.title} · {fmtDur(c.min)}</div>
              <div className="text-[11px] text-ink-3">in your {d.target === 'assignments' ? 'Assignments' : 'Client'} block · due {prettyDate(d.due)}</div></div>
          </motion.button>
        ))}
        {missed.map(d => <ReslotRow key={d.id} d={d} />)}
        {active.filter(d => !todays.some(t => t.d.id === d.id)).map(d => {
          const left = d.chunks.filter(c => !c.done).reduce((a, c) => a + c.min, 0)
          return (
            <button key={d.id} onClick={() => setEdit(d)} className="w-full glass rounded-[18px] px-3.5 py-2.5 flex items-center gap-3 text-left">
              <span className="text-lg">📚</span>
              <div className="flex-1 min-w-0"><div className="text-sm font-bold truncate">{d.title}</div><div className="text-[11px] text-ink-3">due {prettyDate(d.due)} · {fmtDur(left)} left · {d.chunks.filter(c => !c.done).length} chunks</div></div>
              <span className={`text-[10px] font-extrabold ${diffDays(d.due, today) <= 1 ? 'text-danger' : 'text-ink-3'}`}>{diffDays(d.due, today)}d</span>
            </button>
          )
        })}
        {!active.length && <button onClick={() => setEdit('new')} className="w-full glass rounded-[18px] p-3.5 text-left text-sm text-ink-3">Add an assignment or client deadline — Kairo splits it into your blocks.</button>}
      </div>
      {edit && <DeadlineSheet initial={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </Section>
  )
}

function ReslotRow({ d }: { d: Deadline }) {
  const today = dateKey()
  const save = useStore(s => s.save)
  const cap = useCapacity()
  const missedMin = d.chunks.filter(c => c.date < today && !c.done).reduce((a, c) => a + c.min, 0)
  const reslot = () => {
    const keep = d.chunks.filter(c => c.done || c.date >= today)
    const r = slotDeadline({ effortMin: missedMin, from: today, due: d.due, capacity: date => cap(d.target, d.id)(date) - keep.filter(c => c.date === date && !c.done).reduce((a, c) => a + c.min, 0) })
    const merged = new Map<string, number>()
    for (const c of [...keep.filter(c => !c.done), ...r.chunks]) merged.set(c.date, (merged.get(c.date) ?? 0) + c.min)
    save('deadlines', { ...d, chunks: [...keep.filter(c => c.done), ...[...merged.entries()].map(([date, min]) => ({ date, min, done: false }))].sort((a, b) => a.date.localeCompare(b.date)) })
  }
  return (
    <div className="rounded-[18px] px-3.5 py-2.5 border border-warning/40 bg-warning/[.06] flex items-center gap-3">
      <span>⚠️</span><div className="flex-1 text-[12px]"><b>{d.title}</b> — {fmtDur(missedMin)} missed</div>
      <Pill variant="lavender" className="h-8 text-[11px]" onClick={reslot}>Re-slot</Pill>
    </div>
  )
}

export function DeadlineSheet({ initial, onClose, preset }: { initial: Deadline | null; onClose: () => void; preset?: { title?: string; due?: string } }) {
  const today = dateKey()
  const save = useStore(s => s.save)
  const remove = useStore(s => s.remove)
  const cap = useCapacity()
  const [title, setTitle] = useState(initial?.title ?? preset?.title ?? '')
  const [due, setDue] = useState(initial?.due ?? preset?.due ?? addDays(today, 5))
  const [hours, setHours] = useState(initial ? initial.effortMin / 60 : 3)
  const [target, setTarget] = useState<Deadline['target']>(initial?.target ?? 'assignments')
  const [buffer, setBuffer] = useState(false)
  const plan = useMemo(() => slotDeadline({ effortMin: Math.round(hours * 60) + (buffer ? 30 : 0), from: today, due, capacity: cap(target, initial?.id) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hours, due, target, buffer, today])
  const days: string[] = []; for (let d = today; d <= due && days.length < 14; d = addDays(d, 1)) days.push(d)
  const byDate = new Map(plan.chunks.map(c => [c.date, c.min]))
  useEffect(() => { setBuffer(false) }, [due, hours])
  return (
    <Sheet open onClose={onClose} title={initial ? 'Edit deadline' : 'New deadline'}>
      <div className="space-y-3">
        <Field label="What"><input className="field" value={title} onChange={e => setTitle(e.target.value)} placeholder="Marketing assignment" /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Due"><input type="date" className="field" min={today} value={due} onChange={e => setDue(e.target.value)} /></Field>
          <Field label={`Effort: ${hours} h`}><input type="range" min={0.5} max={20} step={0.5} value={hours} onChange={e => setHours(Number(e.target.value))} className="w-full accent-[#eeedea] mt-3" /></Field>
        </div>
        <Field label="Goes into">
          <div className="flex gap-1.5">{(['assignments', 'client'] as const).map(t => <button key={t} onClick={() => setTarget(t)} className={`flex-1 h-9 rounded-full text-xs font-bold ${target === t ? 'bg-lavender text-[#191818]' : 'glass text-ink-2'}`}>{t === 'assignments' ? 'Assignments blocks' : 'Client blocks'}</button>)}</div>
        </Field>
        <div>
          <div className="label mb-1.5">Kairo's plan · {plan.chunks.length} chunk{plan.chunks.length === 1 ? '' : 's'}</div>
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.min(7, days.length)},1fr)` }}>
            {days.slice(0, 14).map((d, i) => {
              const m = byDate.get(d), isDue = d === due
              return (
                <div key={d} className={`rounded-[10px] min-h-[64px] p-1 text-center text-[9px] font-extrabold border ${isDue ? 'border-danger/50 bg-danger/10 text-danger' : 'border-white/[.06] bg-white/[.03] text-ink-3'}`}>
                  {weekdayShort(d)[0]}<span className="block text-[8px] opacity-70">{Number(d.slice(8))}</span>
                  {m && <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 15, delay: i * 0.04 }}
                    className="mt-1 rounded-md py-0.5 text-[8.5px] text-[#191818] bg-lavender">{fmtDur(m)}</motion.div>}
                  {isDue && <div className="mt-1 text-[8px]">DUE</div>}
                </div>
              )
            })}
          </div>
        </div>
        {plan.short > 0 && <div className="rounded-[14px] p-2.5 text-[11.5px] border border-danger/40 bg-danger/10"><b className="text-danger">⚠ Won't fit:</b> {fmtDur(plan.short)} more than your free block time before {prettyDate(due)}. Add time in the timetable or move the deadline.</div>}
        {!plan.short && plan.tight && !buffer && <div className="rounded-[14px] p-2.5 text-[11.5px] border border-warning/40 bg-warning/10"><b className="text-warning">⚠ Tight:</b> finishes on the last possible day with no buffer. <button onClick={() => setBuffer(true)} className="font-extrabold text-lavender">Add 30 min buffer</button></div>}
        <div className="flex gap-2">
          {initial && <Pill variant="danger" onClick={() => { remove('deadlines', initial.id); onClose() }}><X size={16} /></Pill>}
          {initial && <Pill className="flex-1" onClick={() => { save('deadlines', { ...initial, done: true }); onClose() }}>Mark done</Pill>}
          <Pill variant="white" className="flex-[1.6] h-11" disabled={!title.trim() || !plan.chunks.length} onClick={() => {
            save('deadlines', { id: initial?.id ?? uid(), title: title.trim(), due, effortMin: Math.round(hours * 60), target, chunks: plan.chunks, done: false, createdAt: initial?.createdAt ?? Date.now() })
            navigator.vibrate?.(20); onClose()
          }}>Place {plan.chunks.length} chunk{plan.chunks.length === 1 ? '' : 's'}</Pill>
        </div>
      </div>
    </Sheet>
  )
}
