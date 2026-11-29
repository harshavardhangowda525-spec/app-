import { AnimatePresence, motion } from 'framer-motion'
import { Minus, Plus, Search, Star, Trash2, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FOODS, SIZED, countStep, foodById, nutrition, searchFoods, unitLabel, type FoodDef, type Size } from '../data/foods'
import { tableItem, withCount } from '../lib/foodcalc'
import type { FoodItem, UsualMeal } from '../lib/types'
import { uid } from '../lib/time'
import { useStore } from '../store/useStore'

const ORB = ['linear-gradient(145deg,#ffd9a0,#d99a4c)', 'linear-gradient(145deg,#ffc7a8,#e0734a)', 'linear-gradient(145deg,#c9f0d8,#6cc59a)', 'linear-gradient(145deg,#d9ccff,#8f7be0)', 'linear-gradient(145deg,#fff0c8,#f2c35c)']
export const emojiFor = (it: FoodItem) => (it.food && foodById.get(it.food)?.emoji) || '🍽️'

/** Number that flips when it changes. */
function Flip({ v }: { v: string }) {
  return (
    <span className="relative inline-grid overflow-hidden h-[20px] min-w-[18px] place-items-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={v} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className="font-black text-[15px]">{v}</motion.span>
      </AnimatePresence>
    </span>
  )
}

function SizeSeg({ value, onChange, id }: { value: Size; onChange: (s: Size) => void; id: string }) {
  return (
    <div className="relative flex rounded-[12px] p-[3px] bg-black/25 border border-white/10 w-full">
      {(['S', 'M', 'L'] as const).map(s => (
        <button key={s} onClick={() => { onChange(s); navigator.vibrate?.(8) }} className={`relative flex-1 h-7 text-[11px] font-extrabold z-[1] ${value === s ? 'text-[#2A1420]' : 'text-ink-2'}`}>
          {value === s && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-[9px] -z-[1]" style={{ background: 'linear-gradient(90deg,#fff,#ffe3d6)', boxShadow: '0 0 16px #ffb59a88' }} transition={{ type: 'spring', stiffness: 500, damping: 34 }} />}
          {s === 'S' ? 'Small' : s === 'M' ? 'Medium' : 'Large'}
        </button>
      ))}
    </div>
  )
}

export function ItemCard({ it, idx, onChange, onFix, onRemove }: { it: FoodItem; idx: number; onChange: (it: FoodItem) => void; onFix: () => void; onRemove: () => void }) {
  const f = it.food ? foodById.get(it.food) : undefined
  const unit = f?.unit ?? 'serving'
  const step = f ? countStep(unit) : 0.5
  const count = it.count ?? 1
  const sized = f ? SIZED.includes(unit) : true
  const per = f ? nutrition(f, 1, it.size ?? 'M') : null
  const lowConf = it.p != null && it.p < 0.6
  return (
    <motion.div layout initial={{ opacity: 0, y: 18, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: -40, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26, delay: 0.15 + idx * 0.08 }}
      className={`relative rounded-[18px] p-2.5 border ${idx === 0 ? 'glow-border border-transparent' : 'border-white/10'}`} style={{ background: 'linear-gradient(160deg,#ffffff10,#ffffff04)' }}>
      <div className="flex items-center gap-2.5">
        <button onClick={onFix} className="size-10 rounded-[13px] grid place-items-center text-[20px] shrink-0 kai-float" style={{ background: ORB[idx % ORB.length], boxShadow: 'inset 0 1px 0 #ffffff50, 0 6px 14px #0006', animationDelay: `${-idx * 0.7}s` }} aria-label="Fix this food">{emojiFor(it)}</button>
        <button onClick={onFix} className="flex-1 min-w-0 text-left">
          <div className="flex items-center gap-1.5 flex-wrap">
            <b className="text-[13px] leading-tight">{it.name || 'Food'}</b>
            {it.src === 'table' ? <span className="text-[8.5px] font-extrabold px-1.5 py-0.5 rounded-full bg-success/12 text-success border border-success/30">TABLE</span>
              : <span className="text-[8.5px] font-extrabold px-1.5 py-0.5 rounded-full bg-warning/12 text-warning border border-warning/30">AI EST.</span>}
            {lowConf && <span className="text-[8.5px] font-extrabold px-1.5 py-0.5 rounded-full bg-lavender/15 text-lavender">check?</span>}
          </div>
          <div className="text-[10px] text-ink-3 font-semibold truncate">{per ? `${per.kcal} kcal · ${Math.round(per.protein)} g P per ${unitLabel(unit, 1)}` : 'not in table · tap to fix'}</div>
        </button>
        <div className="flex items-center rounded-[13px] bg-black/25 border border-white/12 h-8 shrink-0">
          <button onClick={() => { if (count - step <= 0) return onRemove(); onChange(withCount(it, Math.round((count - step) * 2) / 2)); navigator.vibrate?.(8) }} className="w-7 h-full grid place-items-center text-ink-2" aria-label="Less">{count - step <= 0 ? <Trash2 size={13} /> : <Minus size={14} />}</button>
          <Flip v={String(count)} />
          <button onClick={() => { onChange(withCount(it, Math.round((count + step) * 2) / 2)); navigator.vibrate?.(8) }} className="w-7 h-full grid place-items-center text-ink-2" aria-label="More"><Plus size={14} /></button>
        </div>
      </div>
      {sized && (
        <div className="flex items-center gap-2.5 mt-2">
          <SizeSeg id={`${idx}-${it.food ?? it.name}`} value={it.size ?? 'M'} onChange={s => onChange(withCount(it, count, s))} />
          <motion.b key={it.kcal} initial={{ scale: 1.25, color: '#FFB59A' }} animate={{ scale: 1, color: '#F5F3FA' }} className="text-[12.5px] w-14 text-right shrink-0">{Math.round(it.kcal)}</motion.b>
        </div>
      )}
      {!sized && <div className="text-right text-[11px] text-ink-2 font-bold mt-1">{count} {unitLabel(unit, count)} · <motion.span key={it.kcal} initial={{ color: '#FFB59A' }} animate={{ color: '#F5F3FA' }}>{Math.round(it.kcal)} kcal</motion.span></div>}
    </motion.div>
  )
}

/** Tap a food: AI's top guesses (with confidence rings) + search the table + manual numbers. */
export function FixSheet({ it, photo, onPick, onClose, onManual }: { it: FoodItem; photo?: string; onPick: (foodId: string) => void; onClose: () => void; onManual: (it: FoodItem) => void }) {
  const [q, setQ] = useState('')
  const [manual, setManual] = useState(false)
  const [m, setM] = useState({ name: it.name, kcal: it.kcal, protein: it.protein, carbs: it.carbs, fat: it.fat })
  const guesses = useMemo(() => {
    const main = it.food ? [{ food: it.food, p: it.p ?? 0.9 }] : []
    return [...main, ...(it.alts ?? [])].filter(g => foodById.has(g.food)).slice(0, 3)
  }, [it])
  const results = q.trim() ? searchFoods(q, 12) : []
  const C = 2 * Math.PI * 17
  return createPortal(
    <motion.div className="fixed inset-0 z-[70] flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-black/65" onClick={onClose} />
      <motion.div className="relative w-full max-w-[480px] max-h-[88dvh] overflow-y-auto no-scrollbar rounded-t-[28px] border-t border-white/15 px-4 pt-3 pb-[max(18px,env(safe-area-inset-bottom))]"
        style={{ background: 'linear-gradient(180deg,#1b1830,#100f1c)' }} initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/20" />
        <div className="flex items-center justify-between"><div><div className="label !text-ink-3 !text-[10px]">Fix item</div><div className="text-[20px] font-extrabold">What is <span className="bg-clip-text text-transparent" style={{ backgroundImage: 'linear-gradient(90deg,#FFC79E,#EE789E,#C9B8FF)' }}>this?</span></div></div>
          <button onClick={onClose} aria-label="Close" className="size-9 rounded-full glass grid place-items-center"><X size={16} /></button></div>
        {photo && (
          <div className="relative h-[120px] rounded-[20px] overflow-hidden mt-3 border border-white/10">
            <motion.img src={photo} alt="" className="absolute inset-0 size-full object-cover" initial={{ scale: 1 }} animate={{ scale: 1.25 }} transition={{ duration: 6, ease: 'easeOut' }} />
            <div className="absolute inset-0 kai-scanlines" />
            <div className="absolute left-1/2 top-1/2 size-[96px] -m-[48px] rounded-full border-2 border-peach/80" style={{ boxShadow: '0 0 24px #ffb59a88, inset 0 0 24px #ffb59a44' }} />
            <span className="absolute left-2.5 bottom-2.5 text-[10px] font-bold px-2 py-1 rounded-full bg-black/70 border border-white/15">AI saw: {it.name}</span>
          </div>
        )}
        {guesses.length > 0 && <div className="label !text-ink-3 !text-[10px] mt-3">Top guesses</div>}
        <div className="space-y-1.5 mt-1.5">
          {guesses.map((g, i) => {
            const f = foodById.get(g.food)!, n = nutrition(f, 1)
            const pct = Math.round((g.p ?? 0) * 100), col = ['#9BE7C4', '#C9B8FF', '#FFCF7A'][i]
            const sel = g.food === it.food
            return (
              <motion.button key={g.food} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.08 }} onClick={() => onPick(g.food)}
                className={`w-full flex items-center gap-3 p-2.5 rounded-[18px] text-left border ${sel ? 'glow-border border-transparent' : 'border-white/10'}`} style={{ background: 'linear-gradient(160deg,#ffffff10,#ffffff04)' }}>
                <svg viewBox="0 0 40 40" className="size-10 -rotate-90 shrink-0"><circle cx="20" cy="20" r="17" fill="none" stroke="#ffffff14" strokeWidth="4" />
                  <motion.circle cx="20" cy="20" r="17" fill="none" stroke={col} strokeWidth="4" strokeLinecap="round" strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - Math.min(1, pct / 100)) }} transition={{ duration: 1.2, delay: 0.2 + i * 0.1 }} /></svg>
                <div className="flex-1 min-w-0"><b className="text-[13px]">{f.emoji} {f.name}</b><div className="text-[10px] text-ink-3 font-semibold">{n.kcal} kcal · {Math.round(n.protein)} g P per {unitLabel(f.unit, 1)}</div></div>
                <b className="text-[13px]" style={{ color: col }}>{pct ? `${pct}%` : ''}</b>
              </motion.button>
            )
          })}
        </div>
        <label className="mt-3 h-11 rounded-full bg-white/[.06] border border-white/12 flex items-center gap-2 px-3.5 sh-sweep">
          <Search size={15} className="text-ink-3" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${FOODS.length}+ Indian foods… “naan”`} className="bg-transparent outline-none flex-1 text-[13px]" />
        </label>
        <div className="space-y-1.5 mt-2">
          {results.map(f => { const n = nutrition(f, 1); return (
            <button key={f.id} onClick={() => onPick(f.id)} className="w-full flex items-center gap-3 px-3 py-2 rounded-[14px] bg-white/[.04] border border-white/[.07] text-left">
              <span className="text-lg">{f.emoji}</span><div className="flex-1 min-w-0"><b className="text-[12.5px]">{f.name}</b><div className="text-[10px] text-ink-3">{n.kcal} kcal · {Math.round(n.protein)} g P per {unitLabel(f.unit, 1)}</div></div><Plus size={15} className="text-lavender" />
            </button>) })}
          {q.trim() && !results.length && <div className="text-xs text-ink-3 px-1">No match — enter the numbers yourself below.</div>}
        </div>
        <button onClick={() => setManual(v => !v)} className="mt-3 text-[12px] font-bold text-lavender">{manual ? 'Hide manual entry' : 'Enter calories & macros manually'}</button>
        {manual && (
          <div className="mt-2 space-y-2">
            <input className="field" value={m.name} onChange={e => setM({ ...m, name: e.target.value })} placeholder="Food name" />
            <div className="grid grid-cols-4 gap-1.5">
              {(['kcal', 'protein', 'carbs', 'fat'] as const).map(k => (
                <label key={k} className="text-[9px] text-ink-3 font-bold uppercase">{k === 'kcal' ? 'kcal' : `${k} g`}
                  <input type="number" inputMode="decimal" className="field !py-1.5 !px-2 !text-[12px] mt-0.5" value={m[k] || ''} onChange={e => setM({ ...m, [k]: Math.max(0, Number(e.target.value) || 0) })} /></label>
              ))}
            </div>
            <Pill onClick={() => onManual({ ...it, ...m, food: undefined, src: 'ai', count: 1, size: 'M', alts: it.alts })}>Use these numbers</Pill>
          </div>
        )}
        <div className="flex gap-2 mt-3 items-center text-[11px] text-ink-2 px-3 py-2.5 rounded-[14px] border border-lavender/25" style={{ background: 'linear-gradient(90deg,#c9b8ff1a,#ffb59a10)' }}>✦ Kairo remembers your fix — next time it’s chosen automatically.</div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}
function Pill({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className="w-full h-10 rounded-full font-extrabold text-[13px] text-[#1B1430]" style={{ background: 'linear-gradient(90deg,#FFC79E,#EE789E)' }}>{children}</button>
}

/** Search the table and add an item. */
export function AddFoodSheet({ onAdd, onClose }: { onAdd: (it: FoodItem) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const popular = ['chapati', 'rice', 'dal-tadka', 'paneer-butter-masala', 'boiled-egg', 'curd', 'chicken-curry', 'idli', 'dosa', 'milk', 'banana', 'oats'].map(id => foodById.get(id)!).filter(Boolean)
  const list: FoodDef[] = q.trim() ? searchFoods(q, 20) : popular
  return createPortal(
    <motion.div className="fixed inset-0 z-[70] flex items-end justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="absolute inset-0 bg-black/65" onClick={onClose} />
      <motion.div className="relative w-full max-w-[480px] max-h-[85dvh] overflow-y-auto no-scrollbar rounded-t-[28px] border-t border-white/15 px-4 pt-3 pb-[max(18px,env(safe-area-inset-bottom))]"
        style={{ background: 'linear-gradient(180deg,#1b1830,#100f1c)' }} initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/20" />
        <div className="flex items-center justify-between"><div className="text-[19px] font-extrabold">Add food</div><button onClick={onClose} aria-label="Close" className="size-9 rounded-full glass grid place-items-center"><X size={16} /></button></div>
        <label className="mt-3 h-11 rounded-full bg-white/[.06] border border-white/12 flex items-center gap-2 px-3.5">
          <Search size={15} className="text-ink-3" /><input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Search Indian foods…" className="bg-transparent outline-none flex-1 text-[13px]" />
        </label>
        {!q.trim() && <div className="label !text-ink-3 !text-[10px] mt-3">Popular</div>}
        <div className="grid grid-cols-2 gap-1.5 mt-2">
          {list.map((f, i) => { const n = nutrition(f, 1); return (
            <motion.button key={f.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.025 }} onClick={() => { onAdd(tableItem(f.id, 1)); navigator.vibrate?.(12) }}
              className="flex items-center gap-2 px-2.5 py-2 rounded-[14px] bg-white/[.04] border border-white/[.07] text-left">
              <span className="text-xl">{f.emoji}</span><div className="min-w-0"><b className="text-[12px] block truncate">{f.name}</b><span className="text-[10px] text-ink-3">{n.kcal} kcal / {unitLabel(f.unit, 1)}</span></div>
            </motion.button>) })}
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}

/** ★ Save the current items as a usual meal. */
export function SaveUsualButton({ title, items }: { title: string; items: FoodItem[] }) {
  const usual = useStore(s => s.usualMeals)
  const save = useStore(s => s.save)
  const remove = useStore(s => s.remove)
  const sig = JSON.stringify(items.map(i => [i.food ?? i.name, i.count, i.size]))
  const existing = usual.find(u => JSON.stringify(u.items.map(i => [i.food ?? i.name, i.count, i.size])) === sig)
  const [burst, setBurst] = useState(0)
  return (
    <motion.button whileTap={{ scale: 0.85 }} aria-label={existing ? 'Remove from usual meals' : 'Save as usual meal'} disabled={!items.length}
      onClick={() => {
        if (existing) { remove('usualMeals', existing.id); return }
        save('usualMeals', { id: uid(), title: title.trim() || items.map(i => i.name).slice(0, 2).join(' + '), emoji: emojiFor(items[0]), items: items.map(i => ({ ...i, alts: undefined, p: undefined })), uses: 0, lastAt: Date.now(), createdAt: Date.now() })
        setBurst(b => b + 1); navigator.vibrate?.([10, 30, 10])
      }}
      className="relative size-12 rounded-full grid place-items-center glass shrink-0 disabled:opacity-40">
      <motion.span key={burst} initial={burst ? { scale: 0.3, rotate: -90 } : false} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 12 }}>
        <Star size={19} className={existing ? 'text-warning' : 'text-ink-2'} fill={existing ? 'currentColor' : 'none'} />
      </motion.span>
      <AnimatePresence>{burst > 0 && existing && <motion.span key={`r${burst}`} className="absolute inset-0 rounded-full border-2 border-warning" initial={{ scale: 1, opacity: 1 }} animate={{ scale: 1.8, opacity: 0 }} transition={{ duration: 0.6 }} />}</AnimatePresence>
    </motion.button>
  )
}

/** 3D carousel of usual meals on the camera screen. */
export function UsualCarousel({ onPick }: { onPick: (m: UsualMeal) => void }) {
  const usual = useStore(s => s.usualMeals)
  const ref = useRef<HTMLDivElement>(null)
  const [center, setCenter] = useState(0)
  const list = [...usual].sort((a, b) => b.uses - a.uses || b.lastAt - a.lastAt).slice(0, 12)
  if (!list.length) return null
  const W = 128
  return (
    <div>
      <div className="text-[10px] font-extrabold tracking-[.14em] text-white/70 uppercase px-5 mb-1.5 drop-shadow">Or tap a usual</div>
      <div ref={ref} onScroll={e => setCenter(Math.round(e.currentTarget.scrollLeft / (W + 10)))} className="flex gap-2.5 overflow-x-auto no-scrollbar snap-x snap-mandatory px-[calc(50%-64px)] py-2" style={{ perspective: 800 }}>
        {list.map((m, i) => {
          const d = i - center
          const kcal = Math.round(m.items.reduce((a, x) => a + x.kcal, 0)), p = Math.round(m.items.reduce((a, x) => a + x.protein, 0))
          return (
            <motion.button key={m.id} onClick={() => d === 0 ? onPick(m) : ref.current?.scrollTo({ left: i * (W + 10), behavior: 'smooth' })}
              animate={{ rotateY: Math.max(-40, Math.min(40, -d * 32)), scale: d === 0 ? 1 : 0.84, opacity: Math.abs(d) > 2 ? 0 : d === 0 ? 1 : 0.6 }}
              transition={{ type: 'spring', stiffness: 260, damping: 26 }}
              className={`snap-center shrink-0 rounded-[22px] p-2 text-left border backdrop-blur ${d === 0 ? 'glow-border border-transparent sh-sweep' : 'border-white/15'}`}
              style={{ width: W, background: 'linear-gradient(160deg,#ffffff1c,#ffffff08)' }}>
              <div className="h-[64px] rounded-[16px] grid place-items-center text-[34px]" style={{ background: ORB[i % ORB.length], boxShadow: 'inset 0 -16px 24px #0003' }}>{m.emoji}</div>
              <b className="text-[11.5px] block mt-1.5 leading-tight line-clamp-1">{m.title}</b>
              <span className="text-[9.5px] font-bold text-white/70">{kcal} kcal · {p} g P</span>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

