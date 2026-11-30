import { Capacitor } from '@capacitor/core'
import type { FoodItem } from './types'
import { FOOD_CATALOG } from '../data/foods'
import { fromAi } from './foodcalc'

/** In the Android app there is no Vercel server next to the page, so call the live relay. */
const RELAY = Capacitor.isNativePlatform() ? 'https://kairo-chi-gilt.vercel.app/api/analyze-meal' : '/api/analyze-meal'

const KEY = 'kairo-xai-key'
const MODEL = 'kairo-xai-model'
/** The xAI key lives only in this device's localStorage — never in code, backups or the Kairo store. */
export const getXaiKey = () => { try { return localStorage.getItem(KEY) ?? '' } catch { return '' } }
export const setXaiKey = (k: string) => { try { k ? localStorage.setItem(KEY, k.trim()) : localStorage.removeItem(KEY) } catch { /* ignore */ } }
export const getXaiModel = () => { try { return localStorage.getItem(MODEL) ?? '' } catch { return '' } }
const GKEY = 'kairo-gemini-key'
/** Google Gemini key (AIza…) — recommended for meal photos; Groq/xAI key becomes the backup. */
export const getGeminiKey = () => { try { return localStorage.getItem(GKEY) ?? '' } catch { return '' } }
export const setGeminiKey = (k: string) => { try { k ? localStorage.setItem(GKEY, k.trim()) : localStorage.removeItem(GKEY) } catch { /* ignore */ } }
/** Any photo AI configured? */
export const hasVisionKey = () => !!(getGeminiKey() || getXaiKey())
export const setXaiModel = (m: string) => { try { m ? localStorage.setItem(MODEL, m.trim()) : localStorage.removeItem(MODEL) } catch { /* ignore */ } }

export interface MealAnalysis { title: string; items: FoodItem[]; confidence?: string; model?: string; provider?: string }

/** gsk_… = Groq (Llama 4 vision), xai-… = xAI Grok. */
export const providerName = (k?: string): string => (k === undefined ? (getGeminiKey() ? 'Gemini' : providerName(getXaiKey())) : k.startsWith('gsk_') ? 'Groq' : /^(AIza|AQ\.)/.test(k) ? 'Gemini' : k ? 'xAI Grok' : '')

/** Downscale for upload + on-device storage (keeps a POCO C55 fast and IndexedDB small). */
export async function compressImage(file: File, max = 1024, q = 0.72): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url })
    const s = Math.min(1, max / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', q)
  } finally { URL.revokeObjectURL(url) }
}

export async function analyzeMeal(image: string, fixes: Record<string, string> = {}): Promise<MealAnalysis> {
  const gem = getGeminiKey(), other = getXaiKey()
  const key = gem || other
  if (!key) throw new Error('Add your free Gemini key (or a Groq key) in Settings to analyse photos.')
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 55000)
  const r = await fetch(RELAY, {
    method: 'POST', signal: ctrl.signal,
    headers: {
      'Content-Type': 'application/json', 'x-ai-key': key, 'x-ai-provider': gem ? 'gemini' : other.startsWith('gsk_') ? 'groq' : 'xai',
      ...(gem && other ? { 'x-ai-key-backup': other, 'x-ai-backup-provider': other.startsWith('gsk_') ? 'groq' : 'xai' } : {}),
    },
    body: JSON.stringify({ image, model: gem ? undefined : getXaiModel() || undefined, catalog: FOOD_CATALOG }),
  }).catch(e => { throw new Error((e as Error).name === 'AbortError' ? 'The AI took too long — check your connection and try again.' : 'Network error — check your connection.') }).finally(() => clearTimeout(timer))
  const body = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(body?.error || `Analysis failed (${r.status})`)
  const items: FoodItem[] = (Array.isArray(body.items) ? body.items : []).map((i: Record<string, unknown>) => fromAi(i, fixes))
  return { title: String(body.title || 'Meal'), items, confidence: body.confidence, model: body.model, provider: body.provider }
}
