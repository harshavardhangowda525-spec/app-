import { AnimatePresence, motion } from 'framer-motion'
import { apiUrl } from '../lib/apiBase'
import { Check, Keyboard, Mic, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useCapacity } from './DayFlow'
import { slotDeadline } from '../lib/dayflow'
import { addDays, dateKey, prettyDate, uid, weekdayLong } from '../lib/time'
import { getXaiKey } from '../lib/vision'
import { LEAD_STAGES, type BusinessLead, type LeadStage } from '../lib/types'
import { useStore } from '../store/useStore'

type VItem =
  | { type: 'lead'; name: string; stage?: string | null; followUp?: string | null; note?: string }
  | { type: 'meal'; title: string; kcal: number; protein: number; carbs: number; fat: number }
  | { type: 'expense'; amount: number; category: string; note?: string }
  | { type: 'deadline'; title: string; due: string; hours?: number | null }
  | { type: 'task'; title: string }
  | { type: 'water'; glasses: number }

const EXP_CATS = ['Food', 'Travel', 'Gym & health', 'Education', 'Business', 'Subscriptions', 'Shopping', 'Family', 'Other']
const META: Record<VItem['type'], { icon: string; bg: string }> = {
  lead: { icon: '📞', bg: '#4bdc6322' }, meal: { icon: '🍽', bg: '#ff7a3822' }, expense: { icon: '₹', bg: '#ffd27a22' },
  deadline: { icon: '📚', bg: '#eeedea22' }, task: { icon: '✅', bg: '#8fa8ff22' }, water: { icon: '💧', bg: '#8fa8ff22' },
}
function describe(it: VItem): [string, string] {
  switch (it.type) {
    case 'lead': return [`CRM · ${it.name}${it.stage ? ` — ${it.stage.toLowerCase()}` : ''}`, [it.followUp ? `Follow-up ${prettyDate(it.followUp)}` : '', it.note ?? ''].filter(Boolean).join(' · ') || 'Log contact']
    case 'meal': return [`Meal · ${it.title}`, `~${Math.round(it.kcal)} kcal · ${Math.round(it.protein)} g protein`]
    case 'expense': return [`Expense · ₹${Math.round(it.amount).toLocaleString('en-IN')}${it.note ? ` ${it.note}` : ''}`, EXP_CATS.includes(it.category) ? it.category : 'Other']
    case 'deadline': return [`Deadline · ${it.title}`, `Due ${prettyDate(it.due)} · ${it.hours ?? 2} h, auto-slotted`]
    case 'task': return [`Task · ${it.title}`, "Added to today's priorities"]
    case 'water': return [`Water · ${it.glasses} glass${it.glasses === 1 ? '' : 'es'}`, 'Added to today']
  }
}

export function VoiceButton({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <motion.button whileTap={{ scale: 0.88 }} onClick={() => setOpen(true)} aria-label="Voice quick-capture"
        className={`size-10 rounded-full grid place-items-center shadow-[0_6px_18px_rgba(224,67,42,.45)] ${className}`} style={{ background: 'radial-gradient(circle,#ff8a44,#e0432a)' }}>
        <Mic size={18} color="#240b00" />
      </motion.button>
      {open && <VoiceCapture onClose={() => setOpen(false)} />}
    </>
  )
}

type Phase = 'idle' | 'rec' | 'thinking' | 'review' | 'error'

export default function VoiceCapture({ onClose }: { onClose: () => void }) {
  const today = dateKey()
  const leads = useStore(s => s.leads)
  const [phase, setPhase] = useState<Phase>('idle')
  const [err, setErr] = useState('')
  const [transcript, setTranscript] = useState('')
  const [items, setItems] = useState<VItem[]>([])
  const [keep, setKeep] = useState<boolean[]>([])
  const [typing, setTyping] = useState(false)
  const [typed, setTyped] = useState('')
  const [levels, setLevels] = useState<number[]>(Array(18).fill(0.15))
  const rec = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const stream = useRef<MediaStream | null>(null)
  const raf = useRef(0)
  const startedAt = useRef(0)
  const [secs, setSecs] = useState(0)

  useEffect(() => () => { cancelAnimationFrame(raf.current); stream.current?.getTracks().forEach(t => t.stop()) }, [])
  useEffect(() => { if (phase !== 'rec') return; const t = setInterval(() => setSecs(Math.round((Date.now() - startedAt.current) / 1000)), 250); return () => clearInterval(t) }, [phase])

  const send = async (body: Record<string, unknown>) => {
    setPhase('thinking')
    try {
      const r = await fetch(apiUrl('/api/voice'), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-ai-key': getXaiKey() },
        body: JSON.stringify({ ...body, today, weekday: weekdayLong(today), leads: leads.map(l => l.contactName ? `${l.contactName} (${l.businessName})` : l.businessName) }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
      setTranscript(j.transcript || ''); setItems(j.items || []); setKeep((j.items || []).map(() => true)); setPhase('review')
      navigator.vibrate?.([15, 30, 15])
    } catch (e) { setErr((e as Error).message); setPhase('error') }
  }

  const start = async () => {
    if (!getXaiKey().startsWith('gsk_')) { setErr('Add your Groq key (gsk_…) in Settings → Meal photo AI to use voice.'); setPhase('error'); return }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      stream.current = s
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(m => MediaRecorder.isTypeSupported?.(m)) ?? ''
      const mr = new MediaRecorder(s, mime ? { mimeType: mime } : undefined)
      chunks.current = []
      mr.ondataavailable = e => e.data.size && chunks.current.push(e.data)
      mr.onstop = async () => {
        cancelAnimationFrame(raf.current); s.getTracks().forEach(t => t.stop())
        const blob = new Blob(chunks.current, { type: mr.mimeType || 'audio/webm' })
        if (blob.size < 1500) { setPhase('idle'); return }
        const audio = await new Promise<string>(res => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.readAsDataURL(blob) })
        send({ audio })
      }
      const ctx = new AudioContext(); const an = ctx.createAnalyser(); an.fftSize = 64
      ctx.createMediaStreamSource(s).connect(an)
      const buf = new Uint8Array(an.frequencyBinCount)
      const tick = () => { an.getByteFrequencyData(buf); setLevels(Array.from({ length: 18 }, (_, i) => Math.max(0.12, (buf[i + 2] ?? 0) / 255))); raf.current = requestAnimationFrame(tick) }
      tick()
      rec.current = mr; mr.start(); startedAt.current = Date.now(); setSecs(0); setPhase('rec'); navigator.vibrate?.(20)
      setTimeout(() => { if (mr.state === 'recording') mr.stop() }, 120_000)
    } catch { setErr('Microphone blocked — allow it for Kairo in your browser/site settings.'); setPhase('error') }
  }
  const stop = () => { if (rec.current?.state === 'recording') rec.current.stop() }

  const saveAll = useSaveVoiceItems()
  const chosen = items.filter((_, i) => keep[i])

  return createPortal(
    <motion.div data-cover className="fixed inset-0 z-[58] overflow-y-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      style={{ background: 'radial-gradient(120% 55% at 50% -5%,#35333290,transparent 60%),#0b0a0a' }}>
      <div className="mx-auto max-w-[480px] min-h-full flex flex-col px-4 pt-[max(18px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between">
          <div><div className="text-[10px] font-extrabold tracking-[.13em] text-ink-3 uppercase">Quick capture</div>
            <div className="text-[22px] font-extrabold tracking-tight">{phase === 'rec' ? 'Listening…' : phase === 'thinking' ? 'Understanding…' : phase === 'review' ? `Kairo understood · ${items.length}` : 'Hold to talk'}</div></div>
          <button onClick={() => { stop(); onClose() }} aria-label="Close" className="size-9 rounded-full glass grid place-items-center"><X size={16} /></button>
        </div>

        {(phase === 'idle' || phase === 'rec' || phase === 'thinking') && (
          <div className="flex-1 flex flex-col items-center justify-center">
            <motion.button onPointerDown={e => { e.preventDefault(); if (phase === 'idle') start() }} onPointerUp={() => phase === 'rec' && secs >= 1 && stop()}
              onClick={() => { if (phase === 'rec' && secs < 1) return; if (phase === 'rec') stop() }}
              disabled={phase === 'thinking'} animate={{ scale: phase === 'rec' ? 1.08 : 1 }} aria-label={phase === 'rec' ? 'Stop recording' : 'Hold to talk'}
              className="relative size-[112px] rounded-full grid place-items-center select-none touch-none"
              style={{ background: 'radial-gradient(circle,#ff8a44,#e0432a)', boxShadow: '0 0 0 10px #ff5a4522,0 0 0 22px #ff5a4511,0 0 50px #ff5a45aa' }}>
              {phase === 'rec' && [0, 0.8].map(d => <motion.span key={d} className="absolute -inset-1.5 rounded-full border-2 border-pink" initial={{ scale: 1, opacity: 0.9 }} animate={{ scale: 1.7, opacity: 0 }} transition={{ duration: 1.6, repeat: Infinity, delay: d }} />)}
              {phase === 'thinking' ? <span className="size-9 rounded-full border-[3px] border-[#240b00]/25 border-t-[#240b00] animate-spin" /> : <Mic size={40} color="#240b00" />}
            </motion.button>
            <div className="flex gap-[3px] items-center h-12 mt-6">
              {levels.map((l, i) => <motion.i key={i} className="w-1 rounded-full" style={{ background: 'linear-gradient(#ff8a44,#eeedea)' }} animate={{ height: phase === 'rec' ? 6 + l * 40 : 6 }} transition={{ duration: 0.1 }} />)}
            </div>
            <div className="text-[12px] text-ink-2 mt-2 text-center">{phase === 'rec' ? `${secs}s · release (or tap) to finish` : phase === 'thinking' ? 'Turning your words into actions…' : 'Hold the mic and talk. Tap once to start/stop hands-free.'}</div>
            <div className="text-[11px] text-ink-3 mt-4 text-center max-w-[300px] leading-relaxed">Try: “Called Ravi, he's interested, follow up Tuesday. Had 3 chapatis with paneer. Spent 450 on fuel.”</div>
            {phase === 'idle' && (typing ? (
              <div className="w-full mt-5 flex gap-2">
                <input autoFocus value={typed} onChange={e => setTyped(e.target.value)} placeholder="Type it instead…" className="field flex-1" onKeyDown={e => e.key === 'Enter' && typed.trim() && send({ text: typed.trim() })} />
                <button disabled={!typed.trim()} onClick={() => send({ text: typed.trim() })} className="h-11 px-4 rounded-full font-extrabold text-[13px] text-[#191818] disabled:opacity-40" style={{ background: 'linear-gradient(90deg,#ff8a44,#e0432a)' }}>Go</button>
              </div>
            ) : <button onClick={() => setTyping(true)} className="mt-5 text-[12px] font-bold text-lavender flex items-center gap-1.5"><Keyboard size={14} /> Type instead</button>)}
          </div>
        )}

        {phase === 'error' && (
          <div className="flex-1 flex flex-col justify-center gap-3">
            <div className="rounded-2xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger">{err}</div>
            <button onClick={() => setPhase('idle')} className="h-11 rounded-full glass font-extrabold text-sm">Try again</button>
          </div>
        )}

        {phase === 'review' && (
          <div className="flex-1 flex flex-col">
            {transcript && <div className="glass rounded-[16px] p-3 mt-3 text-[12px] text-ink-2 italic">“{transcript}”</div>}
            <div className="space-y-2 mt-3">
              <AnimatePresence>
                {items.map((it, i) => {
                  const [t, sub] = describe(it); const m = META[it.type] ?? META.task
                  return (
                    <motion.button key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.12, type: 'spring', stiffness: 300, damping: 22 }}
                      onClick={() => setKeep(k => k.map((v, j) => (j === i ? !v : v)))}
                      className={`w-full rounded-[16px] p-2.5 flex items-center gap-3 text-left border transition-opacity ${keep[i] ? 'bg-white/[.05] border-white/10' : 'bg-transparent border-white/[.05] opacity-45'}`}>
                      <span className="size-9 rounded-[11px] grid place-items-center text-base shrink-0" style={{ background: m.bg }}>{m.icon}</span>
                      <div className="flex-1 min-w-0"><b className="text-[12.5px] block truncate">{t}</b><span className="text-[10.5px] text-ink-2 font-semibold">{sub}</span></div>
                      <span className={`size-6 rounded-lg grid place-items-center shrink-0 ${keep[i] ? 'bg-success text-[#0a2a1c]' : 'border-[1.5px] border-white/25'}`}>{keep[i] && <Check size={14} strokeWidth={3} />}</span>
                    </motion.button>
                  )
                })}
              </AnimatePresence>
              {!items.length && <div className="glass rounded-[16px] p-3 text-sm text-ink-3">Nothing to log in that. Try again with a call, meal, expense, task or deadline.</div>}
            </div>
            <div className="flex-1" />
            <div className="flex gap-2 pt-4">
              <button onClick={() => { setItems([]); setPhase('idle') }} className="flex-1 h-12 rounded-full glass font-extrabold text-[13px]">Redo</button>
              <motion.button whileTap={{ scale: 0.97 }} disabled={!chosen.length} onClick={() => { saveAll(chosen); navigator.vibrate?.([20, 40, 20]); onClose() }}
                className="flex-[1.6] h-12 rounded-full font-extrabold text-[#191818] disabled:opacity-40" style={{ background: 'linear-gradient(90deg,#ff8a44,#e0432a)' }}>
                Save {chosen.length === items.length && items.length > 1 ? `all ${items.length}` : chosen.length}</motion.button>
            </div>
          </div>
        )}
      </div>
    </motion.div>,
    document.body,
  )
}

function useSaveVoiceItems() {
  const s = useStore()
  const cap = useCapacity()
  return (items: VItem[]) => {
    const today = dateKey()
    const isDate = (d?: string | null) => !!d && /^\d{4}-\d{2}-\d{2}$/.test(d)
    for (const it of items) {
      if (it.type === 'lead') {
        const n = it.name.trim().toLowerCase()
        const found = s.leads.find(l => [l.businessName, l.contactName].some(x => x && (x.toLowerCase() === n || x.toLowerCase().includes(n) || n.includes(x.toLowerCase()))))
        const stage = LEAD_STAGES.includes(it.stage as LeadStage) ? (it.stage as LeadStage) : undefined
        const note = it.note ? `${prettyDate(today)}: ${it.note}` : ''
        const lead: BusinessLead = found
          ? { ...found, stage: stage ?? found.stage, nextFollowUp: isDate(it.followUp) ? it.followUp! : found.nextFollowUp, lastContact: today, notes: [found.notes, note].filter(Boolean).join('\n'), updatedAt: Date.now() }
          : { id: uid(), businessName: it.name.trim(), stage: stage ?? 'Contacted', lastContact: today, nextFollowUp: isDate(it.followUp) ? it.followUp! : undefined, notes: note, source: 'Voice', createdAt: Date.now(), updatedAt: Date.now() }
        s.save('leads', lead)
      } else if (it.type === 'meal') {
        const f = { name: it.title, kcal: +it.kcal || 0, protein: +it.protein || 0, carbs: +it.carbs || 0, fat: +it.fat || 0 }
        s.save('meals', { id: uid(), date: today, at: Date.now(), title: it.title, items: [f], kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, source: 'manual' })
      } else if (it.type === 'expense') {
        if (+it.amount > 0) s.save('expenses', { id: uid(), date: today, amount: +it.amount, category: EXP_CATS.includes(it.category) ? it.category : 'Other', note: it.note, createdAt: Date.now() })
      } else if (it.type === 'deadline') {
        const due = isDate(it.due) && it.due >= today ? it.due : addDays(today, 3)
        const effort = Math.round((+(it.hours ?? 0) || 2) * 60)
        const plan = slotDeadline({ effortMin: effort, from: today, due, capacity: cap('assignments') })
        s.save('deadlines', { id: uid(), title: it.title, due, effortMin: effort, target: 'assignments', chunks: plan.chunks, done: false, createdAt: Date.now() })
      } else if (it.type === 'task') {
        const cur = [...(useStore.getState().priorities[today] ?? [])]
        const slot = [0, 1, 2].find(i => !cur[i]?.trim())
        if (slot != null) cur[slot] = it.title; else cur.push(it.title)
        s.setPriorities(today, cur)
      } else if (it.type === 'water') {
        if (+it.glasses > 0) s.addWater(today, Math.min(10, Math.round(+it.glasses)))
      }
    }
  }
}
