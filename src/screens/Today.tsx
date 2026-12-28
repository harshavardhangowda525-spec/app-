import { LayoutGroup, motion } from 'framer-motion'
import { CalendarPanel, QuickAdd, TimelinePanel, TodayPanel, TopBar, WeekPanel } from '../components/HomePanels'
import { Greeting } from '../components/Greeting'
import { CalendarClock, CalendarDays, Moon, Pencil, Plus, Timer } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AddTaskSheet, TaskSheet } from '../components/TaskSheets'
import { Field, Pill, Section, Sheet } from '../components/ui'
import { useDay, useNow, useWide } from '../lib/hooks'
import { focusInstance } from '../lib/schedule'
import { dateKey, fmtDur, prettyDate } from '../lib/time'
import type { ActivityInstance } from '../lib/types'
import { useNav } from '../store/nav'
import { useStore } from '../store/useStore'
import { dailySummary } from '../lib/analytics'
import { InstallBanner } from '../components/InstallBanner'
import { GoodNightCard, MorningCheckIn } from '../components/SleepWeb'
import { FollowUpsToday, OutreachTarget } from '../components/BusinessPlus'
import { DeadlinesCard, EnergySwapCard, LateBanner, MorningBriefing, ReplanSheet, ShutdownCard } from '../components/DayFlow'
import { DayOrbCard, WeeklyStoryCard } from '../components/LifePlus'
import { useDeepLink } from '../store/deeplink'

export default function Today() {
  const now = useNow(15000)
  const today = dateKey(now)
  const [date, setDate] = useState(today)
  const { items } = useDay(date, now)
  const complete = useStore(s => s.complete)
  const blockStarts = useStore(s => s.blockStarts)
  const markStart = useStore(s => s.markStart)
  const skip = useStore(s => s.skip)
  const { openFocus, open } = useNav()
  const [sheetItem, setSheetItem] = useState<ActivityInstance | null>(null)
  const [adding, setAdding] = useState(false)
  const [editPr, setEditPr] = useState(false)
  const [replan, setReplan] = useState(false)
  const dl = useDeepLink()
  useEffect(() => {
    if (dl.replan) { setReplan(true); dl.clear('replan') }
    if (dl.focus) { const i = items.find(x => x.key === dl.focus); dl.clear('focus'); if (i) startFocus(i) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dl.replan, dl.focus])

  const isToday = date === today
  const focus = isToday ? focusInstance(items) : undefined
  const overdue = items.filter(i => i.status === 'overdue')
  const left = items.filter(i => i.status === 'upcoming' || i.status === 'active').length
  const desk = useWide()
  const top = useRef<HTMLDivElement>(null)
  const taskKey = useNav(n => n.taskKey)
  useEffect(() => {
    if (!taskKey) return
    const i = items.find(x => x.key === taskKey)
    if (i) setSheetItem(i)
    useNav.getState().openTask(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskKey])

  const doComplete = (i: ActivityInstance) => complete(i)
  const startFocus = (i: ActivityInstance) =>
    openFocus({ label: i.title, category: i.category, minutes: i.focusMinutes ?? Math.max(15, Math.min(120, i.endMin - i.startMin)), instanceKey: i.key })

  const endOfDay = isToday && !focus

  const charts = (
      <div className="grid gap-9 xl:grid-cols-12 pt-5">
        <div className="xl:col-span-5 min-w-0 grid"><WeekPanel today={today} /></div>
        <div className="xl:col-span-7 min-w-0 grid"><TimelinePanel items={items} now={now} isToday={isToday} onOpen={setSheetItem} /></div>
      </div>
  )

  return (
    <div className="space-y-4">
      {!desk && <TopBar showBrand />}
      {!desk && <div className="pt-1 pb-[112px]"><Greeting now={now} /></div>}
      <div ref={top} className="grid gap-9 xl:grid-cols-3 scroll-mt-40">
        <div className="xl:col-span-2 min-w-0 grid"><TodayPanel date={date} today={today} items={items} now={now} left={left} startedAt={blockStarts} onDone={doComplete} onOpen={setSheetItem}
          onStart={i => markStart(i.key)} onSkip={skip} onFocus={startFocus} onToday={() => setDate(today)} /></div>
        <CalendarPanel date={date} today={today} onPick={d => { setDate(d); if (!desk) window.scrollTo({ top: Math.max(0, (top.current?.getBoundingClientRect().top ?? 0) + scrollY - 130), behavior: 'smooth' }) }} />
      </div>
      {desk && charts}
      <div className="desk-pair space-y-4 pt-5">
        {/* Missed */}
        {overdue.length > 0 && (
          <Section title={`Missed · ${overdue.length}`}>
            <div className="space-y-2">
              {overdue.map(i => (
                <motion.div layout key={i.key} className="glass rounded-[18px] p-3 space-y-2.5 !border-warning/25">
                  <div className="flex items-center gap-2 justify-between">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{i.title}</div>
                      <div className="text-xs text-warning">{fmtDur(Math.max(0, (now.getHours() * 60 + now.getMinutes()) - i.endMin))} ago</div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Pill variant="white" className="h-8 text-xs flex-1 whitespace-nowrap !px-2" onClick={() => doComplete(i)}>Complete now</Pill>
                    <Pill className="h-8 text-xs flex-1" onClick={() => setSheetItem(i)}>Reschedule</Pill>
                    <Pill className="h-8 text-xs flex-1" onClick={() => skip(i)}>Skip</Pill>
                  </div>
                </motion.div>
              ))}
            </div>
          </Section>
        )}

      {isToday && <LateBanner items={items} now={now} />}
      {isToday && <WeeklyStoryCard />}
      {isToday && <DayOrbCard />}
      {isToday && <MorningBriefing />}
      {isToday && <MorningCheckIn />}
      {isToday && <ShutdownCard items={items} />}
      {isToday && <GoodNightCard />}
      {isToday && <InstallBanner />}

      <Priorities date={date} editing={editPr} setEditing={setEditPr} />
      {isToday && <EnergySwapCard items={items} now={now} />}
      {isToday && <DeadlinesCard />}
      {isToday && <OutreachTarget />}
      {isToday && <FollowUpsToday />}

      </div>
      {!desk && charts}
      {!desk && <div className="pt-5"><QuickAdd /></div>}

      <LayoutGroup>
        {endOfDay && <EndOfDay date={date} />}

      </LayoutGroup>

      {/* Quick actions */}
      <Section title="Quick actions">
        <div className="grid grid-cols-4 gap-2">
          {[
            { icon: <Timer size={20} className="text-peach" />, l: 'Focus', f: () => focus ? startFocus(focus) : useNav.getState().setTab('focus') },
            { icon: <Plus size={20} className="text-lavender" />, l: 'Add slot', f: () => setAdding(true) },
            { icon: <CalendarClock size={20} className="text-success" />, l: 'Re-plan', f: () => setReplan(true) },
            { icon: <CalendarDays size={20} className="text-warning" />, l: 'Timetable', f: () => open('timetable') },
          ].map(a => (
            <motion.button key={a.l} whileTap={{ scale: 0.93 }} onClick={a.f} className="glass rounded-[18px] py-3 flex flex-col items-center gap-1.5">
              {a.icon}<span className="text-[11px] font-semibold text-ink-2">{a.l}</span>
            </motion.button>
          ))}
        </div>
      </Section>

      <TaskSheet item={sheetItem} dayItems={items} onClose={() => setSheetItem(null)} onComplete={doComplete} onFocus={startFocus} />
      {isToday && <ReplanSheet open={replan} items={items} onClose={() => setReplan(false)} onApplied={() => setReplan(false)} />}
      <AddTaskSheet open={adding} onClose={() => setAdding(false)} date={date} dayItems={items} />

    </div>
  )
}

function Priorities({ date, editing, setEditing }: { date: string; editing: boolean; setEditing: (v: boolean) => void }) {
  const items = useStore(s => s.priorities[date]) ?? []
  const setPriorities = useStore(s => s.setPriorities)
  const [draft, setDraft] = useState<string[]>(['', '', ''])
  const filled = items.filter(Boolean)
  return (
    <>
      <Section title="Today's priorities" right={<button onClick={() => { setDraft([0, 1, 2].map(i => items[i] ?? '')); setEditing(true) }} className="text-xs font-semibold text-lavender flex items-center gap-1"><Pencil size={12} /> Edit</button>}>
        {filled.length ? (
          <div className="glass rounded-[20px] p-3.5 space-y-2">
            {filled.map((p, i) => (
              <div key={i} className="flex items-center gap-3 text-sm font-semibold">
                <span className="grid place-items-center size-6 rounded-lg bg-peach/15 text-peach text-xs font-extrabold">{i + 1}</span>{p}
              </div>
            ))}
          </div>
        ) : (
          <button onClick={() => { setDraft(['', '', '']); setEditing(true) }} className="w-full glass rounded-[20px] p-3.5 text-left text-sm text-ink-3">
            Set your top 3 priorities for {date === dateKey() ? 'today' : prettyDate(date)}…
          </button>
        )}
      </Section>
      <Sheet open={editing} onClose={() => setEditing(false)} title="Top 3 priorities">
        <div className="space-y-3">
          {draft.map((v, i) => (
            <Field key={i} label={`Priority ${i + 1}`}>
              <input className="field" value={v} onChange={e => setDraft(d => d.map((x, j) => (j === i ? e.target.value : x)))} placeholder="What matters most?" />
            </Field>
          ))}
          <Pill variant="lavender" className="w-full h-12" onClick={() => { setPriorities(date, draft.map(x => x.trim())); setEditing(false) }}>Save priorities</Pill>
        </div>
      </Sheet>
    </>
  )
}

function EndOfDay({ date }: { date: string }) {
  const data = useStore()
  const s = useMemo(() => dailySummary(data, date), [data, date])
  return (
    <Section title="Daily summary">
      <div className="rounded-[24px] p-4 space-y-3" style={{ background: 'linear-gradient(160deg,#2a2827,#1c1a19)', border: '1px solid rgb(238 237 234 / .25)' }}>
        <div className="flex items-center gap-2 text-lavender text-sm font-bold"><Moon size={16} /> Day wrapped</div>
        <div className="grid grid-cols-3 gap-2 text-center">
          {[[`${s.stats.done}`, 'completed'], [`${s.missed.length}`, 'missed/skipped'], [fmtDur(s.focusMin), 'focus']].map(([v, l]) => (
            <div key={l} className="glass rounded-2xl py-2.5"><div className="text-lg font-extrabold">{v}</div><div className="text-[10px] text-ink-3 font-semibold">{l}</div></div>
          ))}
        </div>
        <div className="text-xs text-ink-2 space-y-1">
          <div>Study: <b className="text-ink">{fmtDur(s.studyMin)}</b> · Outreach: <b className="text-ink">{s.biz.calls} calls, {s.biz.dms} DMs</b></div>
          {s.tomorrowPriorities.length > 0 && <div>Tomorrow: <b className="text-ink">{s.tomorrowPriorities.join(' · ')}</b></div>}
        </div>
        {s.missed.length > 0 && <div className="text-xs text-ink-3">Tip: open a missed item to move it to tomorrow.</div>}
      </div>
    </Section>
  )
}
