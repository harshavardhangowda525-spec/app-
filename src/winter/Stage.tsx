import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { create } from 'zustand'
import { Pill, Sheet } from '../components/ui'
import { useDay, useNow } from '../lib/hooks'
import { dateKey, fmt12 } from '../lib/time'
import { useNav } from '../store/nav'
import { useStore } from '../store/useStore'
import { createSnow, type Snow } from './engine'
import { HAT_AT, outfit, SCARF_AT } from './season'

const read = (k: string, d: number) => { try { const v = localStorage.getItem(k); return v === null ? d : Number(v) } catch { return d } }
interface Prefs { on: boolean; amount: number; sheet: boolean; set: (p: Partial<Pick<Prefs, 'on' | 'amount' | 'sheet'>>) => void }
export const useSnow = create<Prefs>(set => ({
  on: read('kairo-snow-on', 1) !== 0, amount: read('kairo-snow-amount', 1), sheet: false,
  set: p => {
    set(p)
    try { if (p.on !== undefined) localStorage.setItem('kairo-snow-on', p.on ? '1' : '0'); if (p.amount !== undefined) localStorage.setItem('kairo-snow-amount', String(p.amount)) } catch { /* private mode */ }
  },
}))

let snow: Snow | null = null
export const snowApi = () => snow

/** Snowfall behind the app, snow on its cards, the snowman and his shovel. */
export function SnowStage({ reduced, pageKey }: { reduced: boolean; pageKey: string }) {
  const { on, amount } = useSnow()
  return on ? <Live reduced={reduced} pageKey={pageKey} amount={amount} /> : null
}

function Live({ reduced, pageKey, amount }: { reduced: boolean; pageKey: string; amount: number }) {
  const sky = useRef<HTMLCanvasElement>(null), drift = useRef<HTMLCanvasElement>(null), world = useRef<HTMLDivElement>(null)
  const now = useNow(30000)
  const { items, stats } = useDay(dateKey(now), now)
  const water = useStore(s => s.water[dateKey(now)] ?? 0)
  const glasses = useStore(s => s.targets2.waterGlasses)
  const celebration = useStore(s => s.celebration)

  useLayoutEffect(() => {
    const s = createSnow(sky.current!, drift.current!, world.current!)
    snow = s
    if (import.meta.env.DEV || location.hash === '#snow-debug') (window as unknown as { Snow: Snow }).Snow = s
    return () => { s.destroy(); if (snow === s) snow = null }
  }, [])
  useEffect(() => { snow?.page(pageKey) }, [pageKey])
  useEffect(() => { snow?.still(reduced) }, [reduced])
  useEffect(() => { snow?.amount(amount) }, [amount])

  const stage = outfit(stats.done), left = items.filter(i => i.status === 'active' || i.status === 'upcoming')
  const n = useRef(0)
  useEffect(() => {
    snow?.stage(stage)
    snow?.speak(() => {
      const next = left[0]
      const lines = [
        next ? `${next.status === 'active' ? 'Now' : 'Next'}: ${next.title}, ${fmt12(next.start)}.` : 'Nothing left today. Go rest.',
        stats.done < SCARF_AT ? `${SCARF_AT - stats.done} more blocks and I get a scarf.` : stats.done < HAT_AT ? `${HAT_AT - stats.done} more and I get my Santa hat.` : `${stats.done} bulbs lit today. Look up!`,
        water < glasses ? `${glasses - water} more glasses of water today.` : 'All your water is done.',
        'Try my shovel. Drag it through the snow.',
      ]
      return lines[n.current++ % lines.length]
    })
  })

  // Celebrate once the "done" card has been closed, so the cheer is actually seen.
  const last = useRef<{ kind?: string; stage: number }>({ stage })
  useEffect(() => {
    const was = last.current
    if (was.kind === 'task' && !celebration) {
      snow?.cheer(stage > was.stage ? (stage === 2 ? 'You earned me a Santa hat!' : 'A scarf! Thank you.') : left.length ? `Well done. ${left.length} to go.` : 'The whole day, done!')
      last.current = { stage }
    } else if (celebration) last.current = { kind: celebration.kind, stage: was.kind ? was.stage : was.stage }
    else last.current = { stage }
  }, [celebration, stage, left.length])

  return (
    <>
      <canvas ref={sky} className="snow-sky" aria-hidden />
      <div className="snow-layer">
        <canvas ref={drift} className="snow-drift" aria-hidden />
        <div ref={world} className="snow-world" />
      </div>
    </>
  )
}

const COLS = ['#ff5a3c', '#4bdc63', '#ffd27a', '#8fa8ff']
/** One bulb for every block of today. It lights when the block is done. */
export function StringLights() {
  const now = useNow(60000)
  const { items } = useDay(dateKey(now), now)
  const list = items.filter(i => i.status !== 'moved')
  const [W, setW] = useState(() => document.documentElement.clientWidth)
  useEffect(() => { const h = () => setW(document.documentElement.clientWidth); addEventListener('resize', h); return () => removeEventListener('resize', h) }, [])
  const on = useSnow(s => s.on)
  const ref = useRef<SVGSVGElement>(null)
  const w = W / (W < 820 ? 3 : 5)
  const y = (x: number) => { const u = (x % w) / w; return 4 + 4 * 24 * u * (1 - u) }
  const path = useMemo(() => { let d = 'M0 4'; for (let x = 0; x <= W + 8; x += 8) d += ` L${x} ${y(x).toFixed(1)}`; return d }, [W]) // eslint-disable-line react-hooks/exhaustive-deps
  const n = list.length, small = W / Math.max(1, n) < 24 ? 0.74 : 1
  useEffect(() => {
    const els = [...(ref.current?.querySelectorAll('.sw') ?? [])]
    snow?.lights(els.map((el, k) => ({ el, x: ((k + 0.5) * W) / n })))
  }, [n, W, on])
  return (
    <svg ref={ref} aria-hidden className="absolute left-0 top-[env(safe-area-inset-top)] w-full h-[70px] pointer-events-none overflow-visible" style={{ zIndex: 3 }}>
      <defs>{COLS.map((c, k) => <radialGradient key={c} id={`halo-${k}`}><stop offset="0" stopColor={c} stopOpacity=".6" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>)}</defs>
      <path d={path} fill="none" stroke="#1e4a2c" strokeWidth="3" />
      {list.map((it, k) => {
        const x = ((k + 0.5) * W) / n, lit = it.status === 'done'
        return (
          <g key={it.key} transform={`translate(${x} ${y(x)}) scale(${small})`}><g className={`sw ${lit ? 'on' : ''}`}>
            <circle className="bulb-halo" cy="17" r="30" fill={`url(#halo-${k % 4})`} />
            <rect x="-4" y="-1" width="8" height="8" rx="2" fill="#2c6a40" />
            <path className="bulb" d="M-4 7h8c5 6 4 14-4 20-8-6-9-14-4-20z" fill={lit ? COLS[k % 4] : '#3a3735'} />
            <path d="M-2.500 11c-2 3-2 6 0 9" stroke="#fff" strokeOpacity={lit ? 0.75 : 0.2} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </g></g>
        )
      })}
    </svg>
  )
}

export function SnowSheet() {
  const { sheet, on, amount, set } = useSnow()
  const act = (f: () => void) => () => { set({ sheet: false }); setTimeout(f, 280) }
  const tab = useNav(s => s.tab)
  return (
    <Sheet open={sheet} onClose={() => set({ sheet: false })} title="Snow">
      <div className="space-y-3 pb-2">
        <div className="flex items-center justify-between">
          <span className="text-sm">Snow, snowman and shovel</span>
          <Pill variant={on ? 'lavender' : 'glass'} onClick={() => set({ on: !on })}>{on ? 'On' : 'Off'}</Pill>
        </div>
        {on && <>
          <label className="block text-sm">Snowfall
            <input type="range" min={0} max={3} step={0.1} value={amount} onChange={e => set({ amount: Number(e.target.value) })} className="block w-full h-10 accent-[#4bdc63]" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <Pill className="h-11" onClick={act(() => snow?.wind())}>Blow a gust</Pill>
            <Pill className="h-11" onClick={act(() => snow?.refill())}>Heavy snowfall</Pill>
            <Pill className="h-11" onClick={act(() => snow?.clear())}>Clear it all</Pill>
            <Pill className="h-11" onClick={act(() => snow?.reset())}>Start fresh</Pill>
          </div>
          <p className="text-[13px] text-ink-2 leading-relaxed">
            Push snow sideways. Pull it up slowly for a snowball, and drop one on another for a snowman. Drag the shovel to scoop, let go to throw.
            {tab !== 'today' && ' The snowman is easiest to reach on Today.'}
          </p>
        </>}
      </div>
    </Sheet>
  )
}
