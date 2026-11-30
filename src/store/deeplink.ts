import { create } from 'zustand'

/** One-shot intents from notification taps / URLs (?replan=1, ?gap=1, ?shutdown=1, ?focus=<instanceKey>). */
interface DeepLink { replan: boolean; gap: boolean; shutdown: boolean; story: boolean; focus: string | null; clear: (k: 'replan' | 'gap' | 'shutdown' | 'focus' | 'story') => void }
export const useDeepLink = create<DeepLink>(set => ({
  replan: false, gap: false, shutdown: false, story: false, focus: null,
  clear: k => set({ [k]: k === 'focus' ? null : false } as Partial<DeepLink>),
}))

export function applyDeepLink(url: string, setTab: (t: 'today' | 'health' | 'business') => void) {
  let u: URL
  try { u = new URL(url, location.origin) } catch { return }
  const q = u.searchParams, act = q.get('act')
  if (q.get('tab') === 'health') setTab('health')
  else if (q.get('tab') === 'business') setTab('business')
  else if (q.has('replan') || q.has('focus') || q.has('shutdown') || q.has('story')) setTab('today')
  useDeepLink.setState({
    replan: q.has('replan') || act === 'replan',
    gap: q.has('gap') || act === 'gap',
    shutdown: q.has('shutdown'),
    story: q.has('story'),
    focus: q.get('focus') && act === 'focus' ? q.get('focus') : null,
  })
  if ([...q.keys()].length) history.replaceState(null, '', u.pathname)
}
