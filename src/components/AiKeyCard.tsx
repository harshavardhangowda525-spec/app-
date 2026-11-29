import { motion } from 'framer-motion'
import { ExternalLink, Eye, EyeOff, Lock } from 'lucide-react'
import { useState } from 'react'
import { getGeminiKey, getXaiKey, getXaiModel, setGeminiKey, setXaiKey, setXaiModel } from '../lib/vision'
import { Field, Pill } from './ui'

function KeyInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative mt-2.5">
      <input className="field !pr-10 !rounded-[13px] !bg-black/25 font-mono tracking-wide text-[12.5px]" type={show ? 'text' : 'password'} placeholder={placeholder} autoComplete="off" spellCheck={false} value={value} onChange={e => onChange(e.target.value)} />
      <button onClick={() => setShow(v => !v)} aria-label={show ? 'Hide key' : 'Show key'} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
    </div>
  )
}

/** Keys are stored only in this phone's localStorage — never in backups, GitHub or Vercel. */
export function AiKeyCard() {
  const [gem, setGem] = useState(getGeminiKey())
  const [key, setKey] = useState(getXaiKey())
  const [model, setModel] = useState(getXaiModel())
  const [msg, setMsg] = useState<string | null>(null)
  const [, force] = useState(0)
  const gemSaved = !!getGeminiKey(), keySaved = !!getXaiKey()
  const save = () => {
    if (gem.trim() && gem.trim().length < 20) return setMsg('That key looks too short — copy the whole key from Google AI Studio.')
    setGeminiKey(gem); setXaiKey(key); setXaiModel(model); force(n => n + 1)
    setMsg(gem.trim() ? `Saved. Meal photos use Gemini${key.trim() ? ', with ' + (key.startsWith('gsk_') ? 'Groq' : 'xAI') + ' as backup' : ''}.` : key.trim() ? 'Saved on this phone.' : 'Keys removed.')
  }
  return (
    <div className="space-y-3">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glow-border sh-sweep relative rounded-[22px] p-3.5 overflow-hidden"
        style={{ background: 'linear-gradient(160deg,#ffffff12,#ffffff05)', border: '1px solid #ffffff17' }}>
        <div className="flex items-center gap-3">
          <div className="size-11 rounded-[14px] grid place-items-center text-white font-black text-lg shrink-0" style={{ background: 'conic-gradient(from 200deg,#4285F4,#34A853,#FBBC05,#EA4335,#4285F4)', boxShadow: '0 0 22px #4285f466' }}>G</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2"><b className="text-[14px]">Google Gemini</b>
              <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-success/12 text-success border border-success/30">{gemSaved ? '● LIVE' : '✦ RECOMMENDED · FREE'}</span></div>
            <div className="text-[11px] text-ink-2">Best at Indian food · newest Flash model picked automatically</div>
          </div>
        </div>
        <KeyInput value={gem} onChange={setGem} placeholder="Paste your Google AI Studio key" />
        {!gemSaved && (
          <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="mt-2.5 h-10 rounded-full flex items-center justify-center gap-1.5 text-[12.5px] font-extrabold text-[#1B1430]"
            style={{ background: 'linear-gradient(90deg,#FFC79E,#EE789E,#C9B8FF)' }}>✦ Get a free Gemini key <ExternalLink size={13} /></a>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="rounded-[22px] p-3.5" style={{ background: 'linear-gradient(160deg,#ffffff10,#ffffff04)', border: '1px solid #ffffff14' }}>
        <div className="flex items-center gap-3">
          <div className="size-11 rounded-[14px] grid place-items-center text-white font-black text-lg shrink-0 bg-[#f55036]">g</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2"><b className="text-[14px]">Groq <span className="text-ink-3 font-semibold">or xAI</span></b>
              <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-white/8 text-ink-2">{gemSaved ? 'BACKUP' : keySaved ? '● LIVE' : 'OPTIONAL'}</span></div>
            <div className="text-[11px] text-ink-2">{gemSaved ? 'Takes over if Gemini is busy. Also powers voice + coach.' : 'Powers voice capture + weekly coach.'}</div>
          </div>
        </div>
        <KeyInput value={key} onChange={setKey} placeholder="gsk_… (Groq) or xai-… (Grok)" />
        {!gem.trim() && <div className="mt-2"><Field label="Model (optional — blank = automatic)"><input className="field" placeholder={key.startsWith('gsk_') ? 'automatic' : 'grok-4'} value={model} onChange={e => setModel(e.target.value)} /></Field></div>}
      </motion.div>

      <div className="flex gap-2">
        <Pill variant="lavender" className="flex-1 h-11" onClick={save}>Save keys</Pill>
        {(gemSaved || keySaved) && <Pill variant="danger" className="h-11" onClick={() => { setGeminiKey(''); setXaiKey(''); setGem(''); setKey(''); force(n => n + 1); setMsg('Keys removed from this phone.') }}>Remove</Pill>}
      </div>
      {msg && <div className="text-xs text-lavender">{msg}</div>}
      <div className="flex gap-2 text-[11px] text-ink-3 leading-relaxed"><Lock size={13} className="shrink-0 mt-0.5" /> Keys stay on this phone — never in backups, GitHub or Vercel. Photos pass through Kairo’s relay to the AI and aren’t stored.</div>
    </div>
  )
}
