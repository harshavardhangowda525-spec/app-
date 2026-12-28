import { SnowLedge } from '../components/ui'
import { motion } from 'framer-motion'
import { ChevronLeft } from 'lucide-react'
import { useMemo, useState } from 'react'
import { biggestLever, projections, type Projection } from '../lib/lifeplus'
import { useNav } from '../store/nav'
import { useStore } from '../store/useStore'

const TABS: { key: Projection['key']; l: string; color: string }[] = [
  { key: 'weight', l: 'Weight', color: '#4bdc63' }, { key: 'nios', l: 'NIOS', color: '#ffd27a' },
  { key: 'revenue', l: 'Revenue', color: '#8fa8ff' }, { key: 'savings', l: 'Savings', color: '#eeedea' },
]

/** History (solid, drawn in) + projected future (dashed) + what-if future (animated) on one chart. */
function FutureChart({ p, extra, color }: { p: Projection; extra: number; color: string }) {
  const W = 300, H = 190, PAD = 14
  const base = p.future(0), what = p.future(extra)
  const pts = [...p.history, ...base, ...what]
  const xs = pts.map(q => q.x), ys = pts.map(q => q.y).concat(p.goal != null ? [p.goal] : [])
  const x0 = Math.min(...xs, -7), x1 = Math.max(...xs, 7)
  let y0 = Math.min(...ys), y1 = Math.max(...ys); if (y1 - y0 < 1e-6) { y0 -= 1; y1 += 1 }
  const pad = (y1 - y0) * 0.12; y0 -= pad; y1 += pad
  const X = (x: number) => PAD + ((x - x0) / (x1 - x0)) * (W - PAD * 2)
  const Y = (y: number) => H - PAD - ((y - y0) / (y1 - y0)) * (H - PAD * 2)
  const line = (q: { x: number; y: number }[]) => q.map((v, i) => `${i ? 'L' : 'M'}${X(v.x).toFixed(1)} ${Y(v.y).toFixed(1)}`).join(' ')
  const hist = p.history.length ? p.history : [{ x: 0, y: base[0]?.y ?? 0 }]
  const area = `${line(hist)} L${X(hist[hist.length - 1].x)} ${H} L${X(hist[0].x)} ${H}Z`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" preserveAspectRatio="none">
      <defs><linearGradient id={`fa-${p.key}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".35" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      {p.goal != null && <><line x1={PAD} x2={W - PAD} y1={Y(p.goal)} y2={Y(p.goal)} stroke={`${color}66`} strokeDasharray="4 4" /></>}
      <line x1={X(0)} x2={X(0)} y1={PAD} y2={H - PAD} stroke="#ffffff55" strokeWidth="1" />
      <motion.path d={area} fill={`url(#fa-${p.key})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} />
      <motion.path d={line(hist)} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" pathLength={1} strokeDasharray="1" initial={{ strokeDashoffset: 1 }} animate={{ strokeDashoffset: 0 }} transition={{ duration: 1.4, ease: [0.2, 0.8, 0.2, 1] }} />
      <path d={line(base)} fill="none" stroke="#ffffff40" strokeWidth="2" strokeDasharray="3 5" />
      <motion.path fill="none" stroke="#eeedea" strokeWidth="3" strokeLinecap="round" strokeDasharray="7 6" animate={{ d: line(what) }} initial={false} transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        style={{ filter: 'drop-shadow(0 0 6px #eeedea)' }} />
      <motion.circle r="5" fill="#fff" animate={{ cx: X(what[what.length - 1].x), cy: Y(what[what.length - 1].y) }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} style={{ filter: 'drop-shadow(0 0 8px #eeedea)' }} />
    </svg>
  )
}

export default function Future() {
  const data = useStore()
  const { back, open } = useNav()
  const ps = useMemo(() => projections(data), [data])
  const [tab, setTab] = useState<Projection['key']>('weight')
  const p = ps.find(x => x.key === tab)!
  const meta = TABS.find(t => t.key === tab)!
  const [extra, setExtra] = useState<Record<string, number>>(() => Object.fromEntries(ps.map(x => [x.key, x.slider.default])))
  const ex = extra[tab] ?? 0
  const now = p.headline(0), whatIf = p.headline(ex)
  const updateTargets2 = useStore(s => s.updateTargets2)
  return (
    <div className="space-y-3.5 relative">
      <div className="flex items-center gap-2 pt-2">
        <button onClick={back} aria-label="Back" className="size-9 rounded-full glass grid place-items-center"><ChevronLeft size={18} /></button>
        <div><div className="label !text-ink-3 !text-[10px]">Future you</div><div className="text-[22px] font-extrabold tracking-tight">If you keep this <span className="bg-clip-text text-transparent" style={{ backgroundImage: 'linear-gradient(90deg,#ff8a44,#e0432a,#eeedea)' }}>pace…</span></div></div>
      </div>
      <SnowLedge />
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`relative shrink-0 h-8 px-3.5 rounded-full text-[11.5px] font-extrabold ${tab === t.key ? 'text-[#240b00]' : 'text-ink-2 bg-white/[.06]'}`}>
            {tab === t.key && <motion.span layoutId="fut-tab" className="absolute inset-0 rounded-full bg-white -z-0" transition={{ type: 'spring', stiffness: 500, damping: 34 }} />}
            <span className="relative">{t.l}</span>
          </button>
        ))}
      </div>
        <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="space-y-3">
          {p.ready ? (
            <>
              <div className="relative h-[200px] rounded-[22px] overflow-hidden border border-white/10" style={{ background: 'linear-gradient(160deg,#ffffff0e,#ffffff03)' }}>
                <FutureChart p={p} extra={ex} color={meta.color} />
                <span className="absolute left-3 top-2.5 text-[9.5px] font-extrabold text-ink-3 tracking-wider">PAST</span>
                <span className="absolute right-3 top-2.5 text-[9.5px] font-extrabold text-lavender tracking-wider">FUTURE ✦</span>
              </div>
              <div className="glass rounded-[18px] p-3.5">
                <div className="label !text-ink-3 !text-[10px]">At this pace</div>
                <div className="flex items-end justify-between gap-2 mt-0.5">
                  <motion.b key={now.value} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-[24px] font-black tracking-tight" style={{ color: meta.color }}>{now.value}</motion.b>
                  <span className={`text-[11px] text-right font-semibold ${now.good ? 'text-ink-2' : 'text-warning'}`}>{now.sub}</span>
                </div>
              </div>
              <div className="glow-border rounded-[18px] p-3.5 border border-transparent" style={{ background: 'linear-gradient(160deg,#ffffff10,#ffffff04)' }}>
                <div className="flex items-center justify-between gap-2"><b className="text-[12.5px]">{p.slider.label(ex)}</b>
                  <motion.span key={whatIf.value} initial={{ scale: 1.25, opacity: 0.5 }} animate={{ scale: 1, opacity: 1 }} className="text-[12px] font-black text-success text-right">{whatIf.value}</motion.span></div>
                <input type="range" min={p.slider.min} max={p.slider.max} step={p.slider.step} value={ex} onChange={e => { setExtra(s => ({ ...s, [tab]: Number(e.target.value) })); navigator.vibrate?.(4) }}
                  className="w-full mt-3 accent-[#e0432a]" aria-label={p.slider.label(ex)} />
                <div className="text-[11px] text-ink-2 mt-1">{whatIf.sub}</div>
              </div>
              {tab === 'weight' && (
                <label className="glass rounded-[16px] px-3.5 py-2.5 flex items-center gap-3 text-[12.5px] font-semibold">Goal weight
                  <input type="number" inputMode="decimal" className="field !w-24 !py-1.5 ml-auto" value={data.targets2.goalWeight ?? ''} placeholder="kg" onChange={e => updateTargets2({ goalWeight: e.target.value ? Number(e.target.value) : undefined })} /></label>
              )}
            </>
          ) : (
            <div className="glass rounded-[20px] p-5 text-center space-y-2">
              <div className="text-3xl">🔮</div>
              <b className="text-[14px] block">Not enough data yet</b>
              <div className="text-[12px] text-ink-2">{p.need}</div>
              <button onClick={() => (tab === 'weight' ? useNav.getState().setTab('health') : open(tab === 'nios' ? 'study' : tab === 'savings' ? 'money' : 'projects'))}
                className="mt-2 h-10 px-5 rounded-full glass text-[12px] font-extrabold text-lavender">{tab === 'revenue' ? 'Open Business' : 'Open it'}</button>
            </div>
          )}
        </motion.div>
      <div className="grid grid-cols-2 gap-2">
        {ps.map((x, k) => { const t = TABS.find(tt => tt.key === x.key)!; const h = x.headline(0); return (
          <motion.button key={x.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + k * 0.06 }} onClick={() => setTab(x.key)}
            className={`text-left rounded-[16px] p-2.5 border ${tab === x.key ? 'border-white/25 bg-white/[.07]' : 'border-white/[.07] bg-white/[.03]'}`}>
            <div className="text-[9.5px] font-extrabold tracking-wider text-ink-3 uppercase">{t.l}</div>
            <b className="text-[14px] block truncate" style={{ color: x.ready ? t.color : '#8d8985' }}>{x.ready ? h.value : 'needs data'}</b>
            <div className="text-[9.5px] text-ink-2 truncate">{x.ready ? h.sub : x.need}</div>
          </motion.button>
        ) })}
      </div>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="rounded-[16px] p-3 text-[12px] border border-lavender/25" style={{ background: 'linear-gradient(90deg,#eeedea1a,#ff7a3810)' }}>
        <b>Biggest lever this week:</b> <span className="text-ink-2">{biggestLever(ps)}</span>
      </motion.div>
      <div className="text-[10.5px] text-ink-3 px-1">Projections use your real logged trends (last 4–6 weeks). They’re estimates, not promises — keep logging and they sharpen.</div>
    </div>
  )
}
