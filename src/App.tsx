import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { BarChart3, Briefcase, CalendarCheck2, HeartPulse, LayoutGrid, Timer } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo } from 'react'
import { CompletionOverlay } from './components/Tasks'
import { spring } from './components/ui'
import { useDay, useNow, useReducedMotion, useWide } from './lib/hooks'
import { planNotices, syncNotifications } from './lib/notify'
import { usePushSync } from './lib/push'
import { applyDeepLink } from './store/deeplink'
import { buildDay, templateFor } from './lib/schedule'
import { dateKey, fmtClock } from './lib/time'
import { useNav, type Page, type Tab } from './store/nav'
import { useStore } from './store/useStore'
import Today from './screens/Today'
import { noteActivity } from './lib/sleepWeb'
import { startCloudSync } from './lib/cloud'
import { SnowSheet, SnowStage, StringLights, useSnow } from './winter/Stage'
import { Greeting } from './components/Greeting'
import { QuickAdd, TopBar } from './components/HomePanels'
import { SideMenu } from './components/SideMenu'

const Focus = lazy(() => import('./screens/Focus'))
const Business = lazy(() => import('./screens/Business'))
const Projects = lazy(() => import('./screens/Projects'))
const Health = lazy(() => import('./screens/Health'))
const Workouts = lazy(() => import('./pages/Workouts'))
const Money = lazy(() => import('./pages/Money'))
const Goals = lazy(() => import('./pages/Goals'))
const Insights = lazy(() => import('./screens/Insights'))
const More = lazy(() => import('./screens/More'))
const Timetable = lazy(() => import('./pages/Timetable'))
const Study = lazy(() => import('./pages/Study'))
const Reading = lazy(() => import('./pages/Reading'))
const Trading = lazy(() => import('./pages/Trading'))
const Habits = lazy(() => import('./pages/Habits'))
const Settings = lazy(() => import('./pages/Settings'))
const Future = lazy(() => import('./pages/Future'))
const Vault = lazy(() => import('./components/LifePlus').then(m => ({ default: m.GemVaultPage })))
const Manifest = lazy(() => import('./pages/Mind').then(m => ({ default: m.Manifestations })))
const Journal = lazy(() => import('./pages/Mind').then(m => ({ default: m.Journal })))
const ContentStudio = lazy(() => import('./pages/Content').then(m => ({ default: m.ContentStudio })))
const Research = lazy(() => import('./pages/Content').then(m => ({ default: m.ResearchLibrary })))

const TABS: { t: Tab; l: string; I: typeof Timer }[] = [
  { t: 'today', l: 'Today', I: CalendarCheck2 },
  { t: 'focus', l: 'Focus', I: Timer },
  { t: 'health', l: 'Health', I: HeartPulse },
  { t: 'business', l: 'Business', I: Briefcase },
  { t: 'insights', l: 'Insights', I: BarChart3 },
  { t: 'more', l: 'More', I: LayoutGrid },
]

const PAGES: Record<Page, React.ComponentType> = {
  projects: Projects, workouts: Workouts, money: Money, goals: Goals, timetable: Timetable, study: Study, reading: Reading, trading: Trading, habits: Habits, settings: Settings,
  manifest: Manifest, journal: Journal, content: ContentStudio, research: Research, future: Future, vault: Vault,
}
const SCREENS: Record<Tab, React.ComponentType> = { today: Today, focus: Focus, health: Health, business: Business, projects: Projects, insights: Insights, more: More }

export default function App() {
  const hydrated = useStore(s => s.hydrated)
  const { tab, page, dir, setTab } = useNav()
  const reduced = useReducedMotion()
  const activeFocus = useStore(s => s.activeFocus)
  const immersive = tab === 'focus' && !!activeFocus && !page
  const wide = useWide()
  const snowOn = useSnow(s => s.on)
  const now = useNow(60000)
  const pushOn = usePushSync()
  useNotificationSync(pushOn)
  useEffect(() => { window.scrollTo(0, 0) }, [tab, page])
  useEffect(() => { if (hydrated) startCloudSync() }, [hydrated])
  useEffect(() => {
    if (!hydrated) return
    applyDeepLink(location.href, setTab)
    const onMsg = (e: MessageEvent) => { if (e.data?.type === 'kairo-open') applyDeepLink(e.data.url, setTab) }
    navigator.serviceWorker?.addEventListener('message', onMsg)
    return () => navigator.serviceWorker?.removeEventListener('message', onMsg)
  }, [hydrated, setTab])
  useEffect(() => {
    noteActivity()
    const h = () => noteActivity()
    const v = () => document.visibilityState === 'visible' && noteActivity()
    window.addEventListener('pointerdown', h, { passive: true })
    document.addEventListener('visibilitychange', v)
    return () => { window.removeEventListener('pointerdown', h); document.removeEventListener('visibilitychange', v) }
  }, [])

  if (!hydrated) {
    return <div className="ambient h-full grid place-items-center"><motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.6 }} className="text-2xl font-extrabold tracking-tight">Kairo</motion.div></div>
  }

  const Screen = page ? PAGES[page] : SCREENS[tab]
  const key = page ?? tab

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      <div className={`ambient min-h-full ${reduced ? 'reduce-motion' : ''} ${snowOn ? '' : 'no-snow'}`}>
        <SnowStage reduced={reduced} pageKey={key} />
        <StringLights />
        <SnowSheet />
        <div data-snowzone className={wide ? 'mx-auto max-w-[1480px] grid grid-cols-[256px_minmax(0,1fr)] gap-8 px-7 pt-[72px] pb-16' : ''}>
        {wide && (
          <aside className="flex flex-col">
            <div className="h-11 flex items-center text-[21px] font-semibold">Kairo</div>
            <div className="mt-4 mb-5"><Greeting now={now} /></div>
            <SideMenu />
            <div className="mt-[136px]"><QuickAdd hero /></div>
          </aside>
        )}
        <main className={wide ? 'min-w-0' : `mx-auto max-w-[480px] px-4 pt-[calc(58px+env(safe-area-inset-top))] ${immersive ? 'pb-[max(16px,env(safe-area-inset-bottom))]' : 'pb-32'}`}>
          {wide && <TopBar />}
          {/* Entrance-only transition: exit animations + shared layoutIds can stall AnimatePresence, so pages swap instantly and fade/slide in. */}
          <motion.div key={key} className={!wide || key === 'today' ? '' : key === 'focus' ? 'max-w-[480px] mx-auto' : 'desk-cols'}
            initial={reduced ? { opacity: 0 } : { opacity: 0, x: page ? 24 * dir : 0, y: page ? 0 : 8 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}>
            <Suspense fallback={<div className="h-[60vh]" />}><Screen /></Suspense>
          </motion.div>
        </main>
        </div>

        {activeFocus && tab !== 'focus' && <FocusPill />}

        <AnimatePresence>
          {!immersive && !wide && (
            <motion.nav initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} transition={spring}
              className="fixed z-40 left-1/2 -translate-x-1/2 bottom-[max(14px,env(safe-area-inset-bottom))] w-[calc(100%-24px)] max-w-[456px]">
              <div className="flex items-center justify-between rounded-[32px] px-1.5 h-16 bg-[#262424] border border-white/8 shadow-[0_12px_32px_rgba(0,0,0,.45)]">
                {TABS.map(({ t, l, I }) => {
                  const on = tab === t && !page || (t === 'more' && !!page)
                  return (
                    <button key={t} onClick={() => setTab(t)} className="relative flex-1 h-[52px] flex flex-col items-center justify-center gap-[3px]" aria-label={l}>
                      {on && <motion.span layoutId="nav-pill" transition={spring} className="absolute inset-x-0 inset-y-0 rounded-[26px] bg-[#eeedea]" />}
                      <I size={19} strokeWidth={2} className={`relative ${on ? 'text-[#191818]' : 'text-ink-2'}`} />
                      <span className={`relative text-[11px] ${on ? 'font-semibold text-[#191818]' : 'text-ink-2'}`}>{l}</span>
                    </button>
                  )
                })}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>

        <GlobalCelebration reduced={reduced} />
      </div>
    </MotionConfig>
  )
}

function GlobalCelebration({ reduced }: { reduced: boolean }) {
  const celebration = useStore(s => s.celebration)
  const setCelebration = useStore(s => s.setCelebration)
  const now = useNow(60000)
  const { items, stats } = useDay(dateKey(now), now)
  if (celebration?.kind !== 'task') return null
  const next = items.find(i => i.status === 'active' || i.status === 'upcoming')
  return (
    <CompletionOverlay title={celebration.title} done={stats.done} eligible={stats.eligible} pct={stats.pct} next={next} reduced={reduced}
      onEnergy={lvl => useStore.getState().logEnergy(lvl)}
      onContinue={() => { setCelebration(null); useNav.getState().setTab('today') }} onClose={() => setCelebration(null)} />
  )
}

function FocusPill() {
  const f = useStore(s => s.activeFocus)!
  const now = useNow(1000)
  const setTab = useNav(s => s.setTab)
  const left = f.plannedMinutes * 60000 - ((f.pausedAt ?? now.getTime()) - f.startedAt - f.pausedTotalMs)
  return (
    <motion.button initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} onClick={() => setTab('focus')}
      className="fixed z-40 left-1/2 -translate-x-1/2 bottom-[calc(max(14px,env(safe-area-inset-bottom))+76px)] flex items-center gap-2 rounded-full pl-2 pr-4 h-10 peach-grad text-on-peach shadow-[0_8px_24px_rgba(255,110,50,.4)]">
      <span className="size-6 rounded-full bg-white/50 grid place-items-center"><Timer size={14} /></span>
      <span className="text-xs font-bold max-w-[140px] truncate">{f.label}</span>
      <span className="text-xs font-extrabold tabular-nums">{f.pausedAt ? 'Paused' : fmtClock(Math.max(0, left))}</span>
    </motion.button>
  )
}

/** Re-plan OS/web notifications whenever schedule, reminders or settings change. */
function useNotificationSync(pushOn: boolean) {
  const templates = useStore(s => s.templates)
  const overrides = useStore(s => s.overrides)
  const extras = useStore(s => s.extras)
  const completions = useStore(s => s.completions)
  const reminders = useStore(s => s.reminders)
  const settings = useStore(s => s.settings)
  const hydrated = useStore(s => s.hydrated)
  const notices = useMemo(() => {
    const today = dateKey()
    return planNotices(d => buildDay({
      date: d, today, nowMinutes: 0, template: templateFor(d, templates, settings.weekendDays), overrides, extras, completions,
    }).filter(i => i.status === 'upcoming' || i.status === 'active'), reminders)
  }, [templates, overrides, extras, completions, reminders, settings.weekendDays])
  useEffect(() => {
    if (!hydrated) return
    // When phone push is on, the server delivers reminders — skip the in-tab timers to avoid duplicates.
    syncNotifications(notices, settings.notifications && !pushOn).catch(() => {})
  }, [notices, settings.notifications, hydrated, pushOn])
}
