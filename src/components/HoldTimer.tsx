import { motion } from 'framer-motion'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { mmss } from '../lib/workoutMode'

let actx: AudioContext | null = null
function beep(freq = 880, ms = 120, vol = 0.18) {
  try {
    actx = actx ?? new AudioContext()
    const o = actx.createOscillator(), g = actx.createGain()
    o.frequency.value = freq; o.type = 'sine'
    g.gain.setValueAtTime(vol, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + ms / 1000)
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + ms / 1000)
  } catch { /* audio blocked */ }
}

/**
 * Timed-hold timer: big ring that fills as you hold. Countdown to the target (with 3-2-1 beeps and
 * a vibration at 0, then keeps counting overtime) or an open stopwatch. "Done" hands back the seconds held.
 */
export default function HoldTimer({ target, best, onDone, setLabel }: { target: number; best?: number; onDone: (sec: number) => void; setLabel: string }) {
  const [mode, setMode] = useState<'down' | 'up'>('down')
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0) // ms
  const t0 = useRef(0), acc = useRef(0), lastBeep = useRef(-1), wake = useRef<WakeLockSentinel | null>(null)
  useEffect(() => { setRunning(false); setElapsed(0); acc.current = 0; lastBeep.current = -1 }, [setLabel, target])
  useEffect(() => {
    if (!running) return
    t0.current = performance.now()
    navigator.wakeLock?.request('screen').then(w => { wake.current = w }).catch(() => {})
    let raf = 0
    const tick = (t: number) => {
      const e = acc.current + (t - t0.current)
      setElapsed(e)
      if (mode === 'down' && target > 0) {
        const left = Math.ceil(target - e / 1000)
        if (left <= 3 && left >= 1 && lastBeep.current !== left) { lastBeep.current = left; beep(660, 110); navigator.vibrate?.(40) }
        if (left <= 0 && lastBeep.current !== 0) { lastBeep.current = 0; beep(1046, 380, 0.25); navigator.vibrate?.([80, 60, 160]) }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); wake.current?.release().catch(() => {}); wake.current = null }
  }, [running, mode, target])
  const pause = () => { acc.current += performance.now() - t0.current; setRunning(false) }
  const reset = () => { setRunning(false); setElapsed(0); acc.current = 0; lastBeep.current = -1 }
  const sec = elapsed / 1000
  const over = mode === 'down' && target > 0 && sec >= target
  const shown = mode === 'down' && target > 0 ? (over ? sec - target : target - sec) : sec
  const pct = mode === 'down' && target > 0 ? Math.min(1, sec / target) : (sec % 60) / 60
  const R = 88, C = 2 * Math.PI * R
  const ang = pct * 2 * Math.PI - Math.PI / 2
  return (
    <div>
      <div className="relative mx-auto size-[210px]">
        {running && [0, 1].map(i => <motion.div key={i} className="absolute inset-[16px] rounded-full border-2" style={{ borderColor: over ? '#FFCF7A' : '#9BE7C4' }}
          initial={{ scale: 0.9, opacity: 0.7 }} animate={{ scale: 1.25, opacity: 0 }} transition={{ duration: 2, repeat: Infinity, delay: i, ease: 'easeOut' }} />)}
        <svg viewBox="0 0 210 210" className="size-full -rotate-90">
          <defs><linearGradient id="hold-g"><stop offset="0" stopColor={over ? '#FFCF7A' : '#9BE7C4'} /><stop offset="1" stopColor={over ? '#FFB59A' : '#8FB8FF'} /></linearGradient></defs>
          <circle cx="105" cy="105" r={R} fill="none" stroke="rgb(255 255 255 / .08)" strokeWidth="13" />
          <circle cx="105" cy="105" r={R} fill="none" stroke="url(#hold-g)" strokeWidth="13" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)}
            style={{ filter: `drop-shadow(0 0 8px ${over ? '#ffcf7a' : '#9be7c4'})`, transition: running ? 'none' : 'stroke-dashoffset .4s' }} />
        </svg>
        {(running || sec > 0) && <span className="absolute size-3.5 rounded-full bg-white" style={{ left: 105 + R * Math.cos(ang) - 7, top: 105 + R * Math.sin(ang) - 7, boxShadow: '0 0 12px #fff' }} />}
        <div className="absolute inset-0 grid place-items-center text-center pointer-events-none">
          <div>
            <div className={`text-[10px] font-extrabold tracking-[.14em] ${over ? 'text-warning' : 'text-success'}`}>{over ? 'OVERTIME' : running ? 'HOLD' : sec > 0 ? 'PAUSED' : 'READY'}</div>
            <div className="text-[52px] font-black tracking-[-0.05em] leading-none tabular-nums">{over ? '+' : ''}{mmss(shown)}</div>
            <div className="text-[10.5px] text-ink-2 font-bold mt-1">{mode === 'down' ? `target ${mmss(target)}` : 'stopwatch'}{best ? ` · best ${mmss(best)}` : ''}</div>
          </div>
        </div>
      </div>
      <div className="flex gap-2 justify-center mt-3">
        {!running && sec === 0 && (
          <motion.button whileTap={{ scale: 0.95 }} onClick={() => { beep(520, 90); setRunning(true) }} className="h-12 px-8 rounded-full font-extrabold text-[14px] text-[#0a2a1c] flex items-center gap-2" style={{ background: 'linear-gradient(90deg,#9BE7C4,#8FB8FF)' }}><Play size={17} fill="currentColor" /> Start</motion.button>
        )}
        {(running || sec > 0) && (
          <>
            <button onClick={running ? pause : () => setRunning(true)} className="h-12 px-5 rounded-full glass font-extrabold text-[13px] flex items-center gap-1.5">{running ? <><Pause size={15} /> Pause</> : <><Play size={15} /> Resume</>}</button>
            <motion.button whileTap={{ scale: 0.95 }} onClick={() => { const s = Math.round(sec); reset(); if (s > 0) onDone(s) }}
              className="h-12 px-5 rounded-full font-extrabold text-[13px] text-[#1B1430]" style={{ background: 'linear-gradient(90deg,#FFC79E,#EE789E)' }}>✓ Done · save {mmss(Math.round(sec))}</motion.button>
            {!running && <button onClick={reset} aria-label="Reset timer" className="size-12 rounded-full glass grid place-items-center"><RotateCcw size={16} /></button>}
          </>
        )}
      </div>
      <div className="flex justify-center mt-2">
        <button onClick={() => { reset(); setMode(m => (m === 'down' ? 'up' : 'down')) }} className="text-[11px] font-bold text-lavender">{mode === 'down' ? 'Switch to stopwatch' : 'Switch to countdown'}</button>
      </div>
    </div>
  )
}
