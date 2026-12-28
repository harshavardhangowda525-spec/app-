import { ArrowUpRight, BarChart3, Briefcase, Dumbbell, GraduationCap, HeartPulse, House, LayoutGrid, Timer } from 'lucide-react'
import { useDay, useNow } from '../lib/hooks'
import { dateKey } from '../lib/time'
import { useNav, type Page, type Tab } from '../store/nav'
import { useStore } from '../store/useStore'

const MENU: { t?: Tab; p?: Page; l: string; I: typeof Timer }[] = [
  { t: 'today', l: 'Dashboard', I: House }, { t: 'focus', l: 'Focus', I: Timer }, { t: 'health', l: 'Health', I: HeartPulse }, { p: 'workouts', l: 'Workouts', I: Dumbbell },
  { t: 'business', l: 'Business', I: Briefcase }, { p: 'study', l: 'Study', I: GraduationCap }, { t: 'insights', l: 'Insights', I: BarChart3 }, { t: 'more', l: 'More', I: LayoutGrid },
]

export function SideMenu() {
  const { tab, page, setTab, open } = useNav()
  const now = useNow(60000), today = dateKey(now)
  const { items } = useDay(today, now)
  const due = useStore(s => s.leads.filter(l => l.nextFollowUp && l.nextFollowUp <= today && l.stage !== 'Won' && l.stage !== 'Lost').length)
  const badge: Record<string, number> = { Focus: items.filter(i => i.focusMinutes && (i.status === 'active' || i.status === 'upcoming')).length, Business: due }
  return (
    <nav aria-label="Pages" className="grid gap-0.5">
      {MENU.map(({ t, p, l, I }) => {
        const on = p ? page === p : t === 'more' ? (tab === 'more' && !page) || (!!page && page !== 'workouts' && page !== 'study') : tab === t && !page
        return (
          <button key={l} aria-current={on ? 'page' : undefined} onClick={() => { if (p) open(p); else setTab(t!); window.scrollTo(0, 0) }}
            className={`flex items-center gap-3.5 min-h-11 pl-4 pr-2 rounded-full text-left ${on ? 'font-semibold border border-white/15 bg-gradient-to-br from-white/20 to-white/5' : 'text-ink-2 hover:text-ink border border-transparent'}`}>
            <I size={19} /><span className="flex-1">{l}</span>
            {on ? <span className="size-8 rounded-full bg-[#eeedea] text-[#191818] grid place-items-center"><ArrowUpRight size={17} /></span> : badge[l] ? <span className="px-2.5 py-0.5 rounded-full bg-[#ff6420] text-[#200a00] text-[13px] font-semibold">{badge[l]}</span> : null}
          </button>
        )
      })}
    </nav>
  )
}
