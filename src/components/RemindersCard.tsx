import { motion } from 'framer-motion'
import { BellRing } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Card, Pill } from './ui'
import { useCloud } from '../lib/cloud'
import { currentSubscription, disablePush, enablePush, pushSupported, sendTestPush } from '../lib/push'
import type { NotifyPrefs } from '../lib/types'
import { useStore } from '../store/useStore'

const ROWS: [keyof NotifyPrefs, string, string][] = [
  ['blockStart', 'Block start', 'with Start focus / Snooze 10 min'],
  ['late', '“You’re running late”', '10 min after a missed start → Re-plan'],
  ['fuel', 'Calorie & protein gap', '7 PM if you’re short'],
  ['followUps', 'Client follow-ups', '9:30 AM on the due day'],
  ['water', 'Water', 'every 3 h if nothing logged'],
  ['goodNight', 'Good-night nudge', '15 min after your sleep time'],
]

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} aria-label={label} aria-pressed={on} className={`h-6 w-11 rounded-full p-0.5 transition-colors shrink-0 ${on ? 'bg-success' : 'bg-white/15'}`}>
      <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 32 }} className={`block size-5 rounded-full bg-white ${on ? 'ml-auto' : ''}`} />
    </button>
  )
}

export default function RemindersCard() {
  const prefs = useStore(s => s.notifyPrefs)
  const update = useStore(s => s.updateNotifyPrefs)
  const session = useCloud(s => s.session)
  const [subbed, setSubbed] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => { currentSubscription().then(s => setSubbed(!!s)).catch(() => setSubbed(false)) }, [])
  const run = async (f: () => Promise<unknown>, ok: string) => { setBusy(true); setMsg(''); try { await f(); setMsg(ok) } catch (e) { setMsg((e as Error).message) } finally { setBusy(false) } }
  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="size-10 rounded-2xl grid place-items-center bg-lavender/15 shrink-0"><BellRing size={18} className="text-lavender" /></div>
        <div className="flex-1 min-w-0"><div className="text-sm font-bold">Phone reminders</div>
          <div className="text-[11px] text-ink-3">{subbed ? 'On — arrive even when Kairo is closed' : !pushSupported() ? 'Not supported in this browser' : !session ? 'Sign in (Account & sync) to turn on' : 'Off'}</div></div>
        <Pill variant={subbed ? 'lavender' : 'glass'} className="h-8 text-xs" disabled={busy || subbed === null || (!subbed && (!session || !pushSupported()))}
          onClick={() => run(async () => { if (subbed) { await disablePush(); setSubbed(false) } else { await enablePush(); setSubbed(true) } }, subbed ? 'Phone reminders off.' : 'Phone reminders on ✓')}>{subbed ? 'On' : 'Turn on'}</Pill>
      </div>
      <div className={`rounded-[16px] bg-white/[.03] border border-white/[.06] px-3 ${subbed ? '' : 'opacity-50 pointer-events-none'}`}>
        {ROWS.map(([k, l, sub], i) => (
          <div key={k} className={`flex items-center gap-3 py-2.5 ${i < ROWS.length - 1 ? 'border-b border-white/[.06]' : ''}`}>
            <div className="flex-1 min-w-0"><div className="text-[13px] font-semibold">{l}</div><div className="text-[10.5px] text-ink-3">{sub}</div></div>
            <Toggle on={!!prefs[k]} label={l} onClick={() => update({ [k]: !prefs[k] } as Partial<NotifyPrefs>)} />
          </div>
        ))}
      </div>
      <div className={`flex items-center gap-2 ${subbed ? '' : 'opacity-50 pointer-events-none'}`}>
        <div className="flex-1"><div className="text-[13px] font-semibold">Quiet hours</div><div className="text-[10.5px] text-ink-3">no pings while you sleep</div></div>
        <input type="time" className="field !w-[104px] !py-1.5 text-xs" value={prefs.quietFrom} onChange={e => update({ quietFrom: e.target.value })} />
        <span className="text-ink-3 text-xs">–</span>
        <input type="time" className="field !w-[104px] !py-1.5 text-xs" value={prefs.quietTo} onChange={e => update({ quietTo: e.target.value })} />
      </div>
      {subbed && <Pill className="w-full h-10" disabled={busy} onClick={() => run(sendTestPush, 'Test sent — check your notifications.')}>Send a test notification</Pill>}
      {msg && <div className="text-xs text-ink-2">{msg}</div>}
      <p className="text-[10.5px] text-ink-3 leading-relaxed">Works on the installed Kairo web app (Chrome on Android) — no APK. Reminders are sent by Kairo’s server at the right time, usually within a few minutes.</p>
    </Card>
  )
}
