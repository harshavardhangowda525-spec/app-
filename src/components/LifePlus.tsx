import { SnowLedge } from './ui'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Download, Gem as GemIcon, Share2, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BAND_META, GEM_NAME, dayBands, dayScore, gemFor, gemStreak, monthGems, weekStory, type Band, type BandKey, type Gem, type WeekStory } from '../lib/lifeplus'
import { addDays, dateKey, fmtDur, prettyDate, weekOf } from '../lib/time'
import { useNav } from '../store/nav'
import { useDeepLink } from '../store/deeplink'
import { useStore } from '../store/useStore'

const GEM_GRAD: Record<string, string> = {
  '#ff5a45': 'linear-gradient(135deg,#ffe0cc,#ff5a45 55%,#eeedea)', '#ffd27a': 'linear-gradient(135deg,#fff0c8,#ffd27a 55%,#ff7a38)',
  '#4bdc63': 'linear-gradient(135deg,#d9ffe0,#4bdc63 55%,#8fa8ff)', '#8fa8ff': 'linear-gradient(135deg,#dbe8ff,#8fa8ff 55%,#eeedea)',
  '#eeedea': 'linear-gradient(135deg,#ffffff,#eeedea 50%,#8fa8ff)', '#ff7a38': 'linear-gradient(135deg,#ffe0a8,#ff7a38 55%,#ff5a45)',
}
export const gemBg = (g: Gem) => (g.tier === 'dull' ? 'linear-gradient(135deg,#413f3e,#2a2827)' : g.tier === 'radiant' ? 'linear-gradient(135deg,#ffffff,#eeedea 35%,#8fa8ff 60%,#4bdc63)' : GEM_GRAD[g.color] ?? GEM_GRAD['#eeedea'])

function CountUp({ to, dur = 1.4 }: { to: number; dur?: number }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    let raf = 0; const t0 = performance.now(), from = 0
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / (dur * 1000)); setV(Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
  }, [to, dur])
  return <>{v}</>
}

/* ================= 1 · Day Orb ================= */

export function useDayBands(date = dateKey()) {
  const data = useStore()
  return useMemo(() => { const bands = dayBands(data, date); return { bands, score: dayScore(bands) } },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.completions, data.meals, data.sales, data.sleeps, data.focusSessions, data.workouts, data.studySessions, data.healthProfile, data.targets2, data.templates, date])
}

export function DayOrbCard() {
  const data = useStore()
  const { bands, score } = useDayBands()
  const streak = useMemo(() => gemStreak(data), [data])
  const { open, setTab } = useNav()
  const go = (k: BandKey) => {
    if (k === 'gym') open('workouts'); else if (k === 'study') open('study'); else if (k === 'fuel' || k === 'sleep') setTab('health')
    else if (k === 'business') setTab('business'); else setTab('focus')
    navigator.vibrate?.(10)
  }
  const live = bands.filter(b => b.applies)
  const S = 210, stroke = 8, gap = 4
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative rounded-[26px] p-4 overflow-hidden border border-white/10" style={{ background: 'linear-gradient(160deg,#ffffff0e,#ffffff03)' }}>
      <div className="kai-aurora !opacity-40" />
      <div className="relative flex items-center justify-between">
        <div><div className="label !text-ink-3 !text-[10px]">Your day orb</div><div className="text-[13px] text-ink-2 font-semibold">{score >= 85 ? 'Radiant pace ✦' : score >= 70 ? 'Strong day so far' : score >= 55 ? 'Building up' : 'Every band counts'}</div></div>
        <button onClick={() => open('vault')} className="h-8 px-3 rounded-full glass text-[11px] font-extrabold text-lavender flex items-center gap-1"><GemIcon size={13} /> Vault</button>
      </div>
      <div className="relative mx-auto mt-2" style={{ width: S, height: S }}>
        <div className="kai-ringspin" />
        <motion.div className="absolute rounded-full" style={{ inset: live.length * (stroke + gap) + 6, background: 'radial-gradient(circle at 35% 30%,#ffffff44,transparent 35%),radial-gradient(circle at 50% 60%,#2f2d2c,#131110 70%)', boxShadow: `0 0 ${30 + score * 0.6}px #eeedea22, inset 0 0 30px #000` }}
          animate={{ scale: [1, 1.04, 1] }} transition={{ duration: Math.max(1.6, 4 - score / 40), repeat: Infinity, ease: 'easeInOut' }} />
        <svg viewBox={`0 0 ${S} ${S}`} className="absolute inset-0 -rotate-90">
          {live.map((b, i) => {
            const r = S / 2 - stroke / 2 - i * (stroke + gap), C = 2 * Math.PI * r
            return (
              <g key={b.key} onClick={() => go(b.key)} className="cursor-pointer">
                <circle cx={S / 2} cy={S / 2} r={r} fill="none" stroke="rgb(255 255 255 / .07)" strokeWidth={stroke} />
                <motion.circle cx={S / 2} cy={S / 2} r={r} fill="none" stroke={b.color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={C}
                  initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - Math.max(0.01, b.value)) }} transition={{ duration: 1.8, delay: 0.15 * i, ease: [0.2, 0.8, 0.2, 1] }}
                  style={{ filter: `drop-shadow(0 0 5px ${b.color})` }} />
              </g>
            )
          })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center pointer-events-none">
          <div><div className="text-[44px] font-black tracking-[-0.05em] leading-none"><CountUp to={score} /></div>
            <div className="text-[9px] font-extrabold tracking-[.14em] text-ink-2">DAY SCORE</div>
            {streak > 0 && <div className="text-[10px] font-extrabold text-success mt-0.5">🔥 {streak}-day streak</div>}</div>
        </div>
      </div>
      <div className="relative grid grid-cols-2 gap-1.5 mt-3">
        {bands.map((b, i) => (
          <motion.button key={b.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: b.applies ? 1 : 0.45, y: 0 }} transition={{ delay: 0.2 + i * 0.06 }} whileTap={{ scale: 0.96 }} onClick={() => go(b.key)}
            className="flex items-center gap-2 px-2.5 py-2 rounded-[12px] bg-white/[.04] border border-white/[.07] text-left">
            <i className="size-2.5 rounded-[3px] shrink-0" style={{ background: b.color, boxShadow: `0 0 8px ${b.color}` }} />
            <span className="text-[11.5px] font-bold flex-1">{b.label}</span>
            <span className="text-[10px] text-ink-2 font-semibold">{b.applies ? b.detail : 'off today'}</span>
          </motion.button>
        ))}
      </div>
    </motion.div>
  )
}

/* ================= 1 · Gem reveal (end of day) & Vault ================= */

export function GemCrystal({ gem, size = 130 }: { gem: Gem; size?: number }) {
  const bg = gemBg(gem)
  return (
    <div className="gem-3d" style={{ width: size, height: size * 1.15 }}>
      <div className="f" style={{ background: bg }} /><div className="f f2" style={{ background: bg }} /><div className="f f3" style={{ background: bg }} />
      {gem.tier !== 'dull' && <div className="s" />}
    </div>
  )
}

export function GemReveal({ date, onClose }: { date: string; onClose: () => void }) {
  const data = useStore()
  const gem = useMemo(() => gemFor(data, date), [data, date])
  const month = useMemo(() => monthGems(data, date.slice(0, 7), date), [data, date])
  const earned = month.filter(g => g && g.tier !== 'dull').length
  useEffect(() => { navigator.vibrate?.([20, 60, 30, 60, 50]) }, [])
  return createPortal(
    <motion.div data-cover className="fixed inset-0 z-[62] overflow-y-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ background: 'radial-gradient(120% 60% at 50% 20%,#3b3938,#0e0c0b 70%)' }}>
      <div className="mx-auto max-w-[480px] min-h-full flex flex-col px-5 pt-[max(22px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))]">
        <div className="text-[10px] font-extrabold tracking-[.14em] text-ink-3 uppercase">Day complete · {prettyDate(date)}</div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="text-[22px] font-extrabold tracking-tight">
          {gem.tier === 'dull' ? 'A rough stone today' : <>You earned a <span className="bg-clip-text text-transparent" style={{ backgroundImage: 'linear-gradient(90deg,#ff8a44,#e0432a,#eeedea)' }}>{GEM_NAME[gem.tier]}</span></>}
        </motion.div>
        <div className="relative h-[280px] grid place-items-center" style={{ perspective: 700 }}>
          {gem.tier !== 'dull' && <div className="kai-rays" style={{ width: 280, height: 280 }} />}
          <motion.div className="absolute size-[220px] rounded-full" style={{ background: `radial-gradient(circle, ${gem.tier === 'dull' ? '#ffffff14' : '#eeedea55'}, transparent 65%)` }} animate={{ scale: [0.9, 1.08, 0.9] }} transition={{ duration: 3, repeat: Infinity }} />
          <motion.div initial={{ scale: 0, rotate: -40, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 12, delay: 0.2 }}>
            <GemCrystal gem={gem} size={gem.tier === 'radiant' ? 140 : gem.tier === 'bright' ? 124 : 108} />
          </motion.div>
        </div>
        <div className="text-center text-[12px] text-ink-2">Score <b className="text-ink">{gem.score}</b> · {gem.full} band{gem.full === 1 ? '' : 's'} full{gem.strongest ? ` · strongest: ${BAND_META[gem.strongest].label}` : ''}</div>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="glass rounded-[20px] p-3 mt-4">
          <div className="flex justify-between text-[12px]"><b>{new Date(`${date}T12:00:00`).toLocaleString('en-IN', { month: 'long' })} vault</b><span className="text-ink-2">{earned} gems</span></div>
          <div className="grid grid-cols-7 gap-1.5 mt-2">
            {month.map((g, i) => (
              <motion.div key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1 + i * 0.02, type: 'spring', stiffness: 400, damping: 16 }}
                className="aspect-square gem-shape" style={{ background: g ? gemBg(g) : '#ffffff0a', boxShadow: g?.date === date ? '0 0 14px #fff' : undefined, opacity: g ? 1 : 0.5 }} />
            ))}
          </div>
        </motion.div>
        <div className="flex-1" />
        <motion.button whileTap={{ scale: 0.97 }} onClick={onClose} className="w-full h-12 mt-4 rounded-full font-extrabold text-[#191818]" style={{ background: 'linear-gradient(90deg,#ff8a44,#e0432a,#eeedea)' }}>Add to vault · Good night 🌙</motion.button>
      </div>
    </motion.div>,
    document.body,
  )
}

export function GemVaultPage() {
  const data = useStore()
  const [month, setMonth] = useState(dateKey().slice(0, 7))
  const [sel, setSel] = useState<Gem | null>(null)
  const gems = useMemo(() => monthGems(data, month), [data, month])
  const shift = (n: number) => { const d = new Date(`${month}-15T12:00:00`); d.setMonth(d.getMonth() + n); setMonth(d.toISOString().slice(0, 7)) }
  const firstDow = new Date(`${month}-01T12:00:00`).getDay()
  const earned = gems.filter(g => g && g.tier !== 'dull')
  const { back } = useNav()
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 pt-2">
        <button onClick={back} aria-label="Back" className="size-9 rounded-full glass grid place-items-center"><ChevronLeft size={18} /></button>
        <div className="flex-1"><div className="label !text-ink-3 !text-[10px]">Gem vault</div><div className="text-[22px] font-extrabold tracking-tight">{new Date(`${month}-15T12:00:00`).toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</div></div>
        <button onClick={() => shift(-1)} aria-label="Previous month" className="size-9 rounded-full glass grid place-items-center"><ChevronLeft size={16} /></button>
        <button onClick={() => shift(1)} disabled={month >= dateKey().slice(0, 7)} aria-label="Next month" className="size-9 rounded-full glass grid place-items-center disabled:opacity-30"><ChevronRight size={16} /></button>
      </div>
      <SnowLedge />
      <div className="grid grid-cols-3 gap-2">
        {[[earned.length, 'gems earned'], [earned.filter(g => g!.tier === 'radiant').length, 'radiant'], [gemStreak(data), 'day streak']].map(([v, l]) => (
          <div key={l as string} className="glass rounded-[16px] py-2.5 text-center"><b className="text-lg block">{v}</b><span className="text-[10px] text-ink-2 font-bold">{l}</span></div>
        ))}
      </div>
      <div className="rounded-[22px] p-3 border border-white/10" style={{ background: 'linear-gradient(160deg,#ffffff0e,#ffffff03)' }}>
        <div className="grid grid-cols-7 gap-2 text-center text-[9px] font-extrabold text-ink-3 mb-1.5">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: firstDow }, (_, i) => <span key={`e${i}`} />)}
          {gems.map((g, i) => (
            <motion.button key={i} initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: i * 0.015, type: 'spring', stiffness: 400, damping: 15 }} disabled={!g} onClick={() => g && setSel(g)}
              className="aspect-square relative grid place-items-center">
              <span className="absolute inset-0 gem-shape" style={{ background: g ? gemBg(g) : '#ffffff08', opacity: g ? 1 : 0.6, boxShadow: g?.tier === 'radiant' ? '0 0 12px #fff' : undefined }} />
              <span className="relative text-[9px] font-black text-[#191818]/70">{i + 1}</span>
            </motion.button>
          ))}
        </div>
      </div>
      <div className="text-[11px] text-ink-3 px-1 leading-relaxed">Colour = your strongest area that day · Radiant 85+ · Bright 70+ · Calm 55+ · grey stone = below 55. Tap a gem to relive the day.</div>
      <AnimatePresence>
        {sel && (
          <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-black/70 px-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSel(null)}>
            <motion.div initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0 }} onClick={e => e.stopPropagation()} className="w-full max-w-[340px] rounded-[26px] p-5 text-center border border-white/15" style={{ background: 'linear-gradient(160deg,#2a2827,#171514)' }}>
              <div className="grid place-items-center h-[150px]" style={{ perspective: 600 }}><GemCrystal gem={sel} size={96} /></div>
              <b className="text-[17px]">{GEM_NAME[sel.tier]}</b>
              <div className="text-[12px] text-ink-2">{prettyDate(sel.date)} · score {sel.score}</div>
              <DayBandsMini date={sel.date} />
              <button onClick={() => setSel(null)} className="mt-4 h-10 w-full rounded-full glass font-extrabold text-sm">Close</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
function DayBandsMini({ date }: { date: string }) {
  const data = useStore()
  const bands: Band[] = useMemo(() => dayBands(data, date), [data, date])
  return (
    <div className="space-y-1.5 mt-3 text-left">
      {bands.filter(b => b.applies).map(b => (
        <div key={b.key} className="flex items-center gap-2 text-[11px]"><span className="w-16 font-bold">{b.label}</span>
          <div className="flex-1 h-1.5 rounded-full bg-white/8 overflow-hidden"><motion.div className="h-full rounded-full" style={{ background: b.color }} initial={{ width: 0 }} animate={{ width: `${b.value * 100}%` }} transition={{ duration: 1 }} /></div>
          <span className="w-12 text-right text-ink-2">{b.detail}</span></div>
      ))}
    </div>
  )
}

/* ================= 3 · Weekly Story ================= */

const SEEN = 'kairo-story-seen'
/** Story for the week ending this Sunday (shown Sun ≥ 6 PM and all Monday until opened). */
export function storyWeekAnchor(now = new Date()) {
  const d = dateKey(now), dow = now.getDay()
  if (dow === 0 && now.getHours() >= 18) return d
  if (dow === 1) return addDays(d, -1)
  return null
}

export function WeeklyStoryCard() {
  const dl = useDeepLink()
  const anchor = storyWeekAnchor() ?? (dl.story ? addDays(dateKey(), -((new Date().getDay() + 7) % 7)) : null)
  const [open, setOpen] = useState(false)
  useEffect(() => { if (dl.story && anchor) { setOpen(true); dl.clear('story') } }, [dl, anchor])
  const [seen, setSeen] = useState(() => { try { return localStorage.getItem(SEEN) } catch { return null } })
  if (!anchor || (seen === anchor && !open)) return open && anchor ? <WeeklyStory anchor={anchor} onClose={() => setOpen(false)} /> : null
  return (
    <>
      <motion.button initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} whileTap={{ scale: 0.98 }} onClick={() => setOpen(true)}
        className="relative w-full overflow-hidden rounded-[22px] p-4 flex items-center gap-3 text-left border border-white/10 glow-border" style={{ background: 'linear-gradient(140deg,#240b00,#1f1d1c)' }}>
        <div className="kai-ribbon" style={{ top: 10, background: 'linear-gradient(90deg,transparent,#ff5a4540,#eeedea1c,transparent)' }} />
        <div className="relative size-12 rounded-2xl grid place-items-center text-2xl" style={{ background: 'linear-gradient(135deg,#ff8a44,#e0432a,#eeedea)' }}>▶</div>
        <div className="relative flex-1"><div className="text-sm font-extrabold">Your week story is ready</div><div className="text-[11px] text-ink-2">Tap to watch · 5 slides · shareable</div></div>
      </motion.button>
      {open && <WeeklyStory anchor={anchor} onClose={() => { setOpen(false); try { localStorage.setItem(SEEN, anchor) } catch { /* */ } setSeen(anchor) }} />}
    </>
  )
}

const SLIDE_MS = 5200

export function WeeklyStory({ anchor, onClose }: { anchor: string; onClose: () => void }) {
  const data = useStore()
  const st = useMemo(() => weekStory(data, anchor), [data, anchor])
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const N = 5
  useEffect(() => {
    if (paused) return
    const t0 = performance.now() - elapsed
    let raf = 0
    const tick = (t: number) => {
      const e = t - t0
      if (e >= SLIDE_MS) { setElapsed(0); setI(x => (x < N - 1 ? x + 1 : x)); return }
      setElapsed(e); raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, paused])
  const go = (d: number) => { setElapsed(0); setI(x => Math.max(0, Math.min(N - 1, x + d))); navigator.vibrate?.(6) }
  const holdT = useRef<number>()
  const range = `${prettyDate(weekOf(anchor)[0])} – ${prettyDate(anchor)}`
  const bgs = ['linear-gradient(160deg,#240b00,#12100f)', 'linear-gradient(160deg,#2a1712,#12100f)', 'linear-gradient(160deg,#252322,#12100f)', 'linear-gradient(160deg,#272524,#12100f)', 'linear-gradient(160deg,#2a1a10,#12100f)']
  return createPortal(
    <motion.div data-cover className="fixed inset-0 z-[63] select-none" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }}
      onPointerDown={() => { holdT.current = window.setTimeout(() => setPaused(true), 180) }}
      onPointerUp={e => { clearTimeout(holdT.current); if (paused) { setPaused(false); return } const x = e.clientX / window.innerWidth; go(x < 0.33 ? -1 : 1) }}>
      <motion.div className="absolute inset-0" animate={{ background: bgs[i] }} transition={{ duration: 0.6 }} />
      <div className="kai-ribbon" style={{ top: '18%', background: 'linear-gradient(90deg,transparent,#ff5a4555,#eeedea22,transparent)' }} />
      <div className="kai-ribbon" style={{ top: '66%', background: 'linear-gradient(90deg,transparent,#8fa8ff44,#4bdc6355,transparent)', animationDirection: 'alternate-reverse' }} />
      <div className="relative mx-auto max-w-[480px] h-full flex flex-col px-5 pt-[max(14px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))]">
        <div className="flex gap-1">{Array.from({ length: N }, (_, k) => (
          <i key={k} className="flex-1 h-[3px] rounded-full bg-white/25 overflow-hidden"><b className="block h-full bg-white" style={{ width: k < i ? '100%' : k === i ? `${(elapsed / SLIDE_MS) * 100}%` : 0 }} /></i>
        ))}</div>
        <div className="flex items-center justify-between mt-3">
          <div className="text-[10px] font-extrabold tracking-[.14em] text-white/70 uppercase">Your week · {range}</div>
          <button onPointerUp={e => { e.stopPropagation(); onClose() }} onPointerDown={e => e.stopPropagation()} aria-label="Close" className="size-8 rounded-full bg-black/30 grid place-items-center"><X size={15} /></button>
        </div>
        {/* entrance-only: exit animations with mode="wait" can stall and leave a slide invisible */}
          <motion.div key={i} className="flex-1 flex flex-col" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }}>
            {i === 0 && <SlideFocus st={st} />}
            {i === 1 && <SlideBody st={st} />}
            {i === 2 && <SlideBiz st={st} />}
            {i === 3 && <SlideWins st={st} />}
            {i === 4 && <SlideShare st={st} range={range} />}
          </motion.div>
        {paused && <div className="absolute inset-x-0 top-1/2 text-center text-[11px] font-bold text-white/70">Paused</div>}
      </div>
    </motion.div>,
    document.body,
  )
}

function Kinetic({ text, className = '', delay = 0 }: { text: string; className?: string; delay?: number }) {
  return <span className={className}>{text.split('').map((ch, k) => (
    <motion.span key={k} className="inline-block" initial={{ y: 40, rotate: 8, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16, delay: delay + k * 0.05 }}>{ch === ' ' ? ' ' : ch}</motion.span>
  ))}</span>
}
const gradTxt = 'bg-clip-text text-transparent'
const gradStyle = { backgroundImage: 'linear-gradient(90deg,#ff8a44,#e0432a,#eeedea)' }

function SlideFocus({ st }: { st: WeekStory }) {
  const h = Math.floor(st.focus / 60), m = st.focus % 60, d = st.focus - st.focusPrev
  return (
    <div className="flex-1 flex flex-col justify-center">
      <div className={`text-[84px] font-black tracking-[-0.06em] leading-[.9] ${gradTxt}`} style={gradStyle}><Kinetic text={`${h}h${m ? ` ${m}m` : ''}`} /></div>
      <div className="text-[24px] font-extrabold mt-2"><Kinetic text="of deep focus" delay={0.4} /></div>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }} className="text-[13px] text-white/75 mt-3">
        {st.focusPrev ? (d >= 0 ? `▲ ${fmtDur(d)} more than last week.` : `▼ ${fmtDur(-d)} less than last week.`) : 'Your first tracked week — the baseline starts here.'}
      </motion.div>
    </div>
  )
}
function Stat({ e, big, sub, delay }: { e: string; big: string; sub: string; delay: number }) {
  return (
    <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay, type: 'spring', stiffness: 220, damping: 20 }}
      className="flex items-center gap-3 px-3.5 py-3 rounded-[18px] bg-black/30 border border-white/15 backdrop-blur mt-2">
      <span className="text-[24px]">{e}</span><div><b className="text-[19px] block leading-tight">{big}</b><span className="text-[11.5px] text-white/70 font-semibold">{sub}</span></div>
    </motion.div>
  )
}
function SlideBody({ st }: { st: WeekStory }) {
  return (
    <div className="flex-1 flex flex-col justify-center">
      <div className="text-[26px] font-extrabold mb-2">Body <span className={gradTxt} style={gradStyle}>&amp; fuel</span></div>
      <Stat e="🏋️" big={`${st.gymDays} gym day${st.gymDays === 1 ? '' : 's'}`} sub="sessions done this week" delay={0.2} />
      <Stat e="🍽" big={`${st.kcalHit} / ${st.days.length} days`} sub="hit your bulk calories" delay={0.35} />
      <Stat e="⚖️" big={st.wDelta == null ? 'No weigh-in' : `${st.wDelta > 0 ? '+' : ''}${st.wDelta} kg`} sub={st.wDelta == null ? 'log weight weekly for trends' : 'vs last weigh-in'} delay={0.5} />
    </div>
  )
}
function SlideBiz({ st }: { st: WeekStory }) {
  return (
    <div className="flex-1 flex flex-col justify-center">
      <div className={`text-[84px] font-black tracking-[-0.06em] leading-[.9] ${gradTxt}`} style={gradStyle}><Kinetic text={String(st.calls + st.dms)} /></div>
      <div className="text-[24px] font-extrabold mt-2"><Kinetic text="people reached" delay={0.3} /></div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="text-[13px] text-white/75 mt-3">{st.calls} calls · {st.dms} DMs{st.won ? ` · ${st.won} client${st.won > 1 ? 's' : ''} won${st.wonValue ? ` · ₹${st.wonValue.toLocaleString('en-IN')}` : ''}` : ''}</motion.div>
    </div>
  )
}
function SlideWins({ st }: { st: WeekStory }) {
  const pr = st.prs[0]
  return (
    <div className="flex-1 flex flex-col justify-center">
      <div className="text-[26px] font-extrabold mb-1">Your week in <span className={gradTxt} style={gradStyle}>wins</span></div>
      {pr && <Stat e="🏆" big={`${pr.name.replace(/\b\w/g, c => c.toUpperCase())} ${pr.kg} kg`} sub={`new PR · ${pr.kg} × ${pr.reps}`} delay={0.2} />}
      <Stat e="💎" big={`${st.earned} gem${st.earned === 1 ? '' : 's'}`} sub={`${st.radiant} radiant${st.best ? ` · best day ${new Date(`${st.best.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long' })}` : ''}`} delay={0.35} />
      <Stat e="📈" big={`Week score ${st.avgScore}`} sub="average of your day orbs" delay={0.5} />
    </div>
  )
}
function SlideShare({ st, range }: { st: WeekStory; range: string }) {
  const save = async (share: boolean) => {
    const url = drawShareCard(st, range)
    const blob = await (await fetch(url)).blob()
    const file = new File([blob], 'kairo-week.png', { type: 'image/png' })
    if (share && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'My week · Kairo' }) } catch { /* cancelled */ } return }
    const a = document.createElement('a'); a.href = url; a.download = 'kairo-week.png'; a.click()
  }
  return (
    <div className="flex-1 flex flex-col">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }} className="glow-border mt-8 rounded-[26px] p-5 border border-white/15" style={{ background: 'linear-gradient(160deg,#ffffff14,#ffffff05)' }}>
        <div className="flex justify-between items-center"><b className="text-[16px]">Week score</b><b className={`text-[36px] font-black ${gradTxt}`} style={gradStyle}>{st.avgScore}</b></div>
        <div className="grid grid-cols-7 gap-1.5 mt-2">{st.gems.map((g, k) => (
          <motion.div key={k} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + k * 0.06, type: 'spring', stiffness: 400, damping: 14 }} className="aspect-square gem-shape" style={{ background: gemBg(g) }} />
        ))}</div>
        <div className="grid grid-cols-7 text-center text-[9px] text-white/50 font-extrabold mt-1">{st.days.map(d => <span key={d}>{new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'narrow' })}</span>)}</div>
        <div className="text-[12px] text-white/75 mt-3">{fmtDur(st.focus)} focus · {st.gymDays} gym days · {st.calls} calls{st.wDelta != null ? ` · ${st.wDelta > 0 ? '+' : ''}${st.wDelta} kg` : ''}</div>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="rounded-[16px] p-3 mt-3 bg-black/30 border border-white/15 text-[12px]"><b>Next week's focus:</b> <span className="text-white/75">{st.nextFocus}</span></motion.div>
      <div className="flex-1" />
      <div className="flex gap-2" onPointerUp={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()}>
        <button onClick={() => save(false)} className="flex-1 h-12 rounded-full glass font-extrabold text-[13px] flex items-center justify-center gap-1.5"><Download size={15} /> Save image</button>
        <button onClick={() => save(true)} className="flex-1 h-12 rounded-full font-extrabold text-[13px] text-[#191818] flex items-center justify-center gap-1.5" style={{ background: 'linear-gradient(90deg,#ff8a44,#e0432a,#eeedea)' }}><Share2 size={15} /> Share</button>
      </div>
    </div>
  )
}

/** Render the share card to a PNG (canvas, no external libs). */
function drawShareCard(st: WeekStory, range: string) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H
  const x = c.getContext('2d')!
  const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#240b00'); bg.addColorStop(1, '#12100f'); x.fillStyle = bg; x.fillRect(0, 0, W, H)
  const rib = x.createLinearGradient(0, 0, W, 0); rib.addColorStop(0, '#ff5a4500'); rib.addColorStop(0.5, '#eeedea55'); rib.addColorStop(1, '#ff5a4500')
  x.save(); x.translate(W / 2, 360); x.rotate(-0.24); x.fillStyle = rib; x.fillRect(-W, -60, W * 2, 120); x.restore()
  const grad = x.createLinearGradient(80, 0, 700, 0); grad.addColorStop(0, '#ff8a44'); grad.addColorStop(0.5, '#e0432a'); grad.addColorStop(1, '#eeedea')
  x.fillStyle = '#ffffffaa'; x.font = '800 34px system-ui'; x.fillText(`MY WEEK · ${range.toUpperCase()}`, 80, 140)
  x.fillStyle = grad; x.font = '900 220px system-ui'; x.fillText(String(st.avgScore), 80, 400)
  x.fillStyle = '#fff'; x.font = '800 56px system-ui'; x.fillText('week score', 80, 480)
  const gx = 80, gw = (W - 160 - 6 * 24) / 7
  st.gems.forEach((g, k) => {
    const cx = gx + k * (gw + 24), cy = 560
    const gg = x.createLinearGradient(cx, cy, cx + gw, cy + gw * 1.15)
    if (g.tier === 'dull') { gg.addColorStop(0, '#413f3e'); gg.addColorStop(1, '#2a2827') } else { gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.4, g.color); gg.addColorStop(1, '#8fa8ff') }
    x.fillStyle = gg; x.beginPath(); x.moveTo(cx + gw / 2, cy); x.lineTo(cx + gw, cy + gw * 0.35); x.lineTo(cx + gw * 0.8, cy + gw * 1.15); x.lineTo(cx + gw * 0.2, cy + gw * 1.15); x.lineTo(cx, cy + gw * 0.35); x.closePath(); x.fill()
  })
  const rows: [string, string][] = [['Deep focus', fmtDur(st.focus)], ['Gym days', String(st.gymDays)], ['Calorie target hit', `${st.kcalHit} / ${st.days.length} days`], ['People reached', String(st.calls + st.dms)], ['Gems earned', `${st.earned} (${st.radiant} radiant)`]]
  rows.forEach(([l, v], k) => { const y = 830 + k * 82; x.fillStyle = '#ffffff99'; x.font = '700 40px system-ui'; x.fillText(l, 80, y); x.fillStyle = '#fff'; x.font = '900 46px system-ui'; const w = x.measureText(v).width; x.fillText(v, W - 80 - w, y) })
  x.fillStyle = grad; x.font = '900 44px system-ui'; x.fillText('Kairo', 80, H - 80)
  x.fillStyle = '#ffffff77'; x.font = '700 30px system-ui'; const tag = 'Own every hour'; x.fillText(tag, W - 80 - x.measureText(tag).width, H - 82)
  return c.toDataURL('image/png')
}
