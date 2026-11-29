import { foodById, matchFood, nutrition, type Size } from '../data/foods'
import type { FoodAlt, FoodItem } from './types'

/** A table-backed item: numbers always come from the nutrition table. */
export function tableItem(foodId: string, count = 1, size: Size = 'M', extra: Partial<FoodItem> = {}): FoodItem {
  const f = foodById.get(foodId)
  if (!f) throw new Error(`Unknown food ${foodId}`)
  return { ...extra, name: f.name, food: f.id, count, size, src: 'table', ...nutrition(f, count, size) }
}

/** Re-derive nutrition after count/size changes (AI-estimate items scale proportionally). */
export function withCount(it: FoodItem, count: number, size: Size = it.size ?? 'M'): FoodItem {
  if (it.food && foodById.has(it.food)) return tableItem(it.food, count, size, { p: it.p, alts: it.alts, boost: it.boost, aiName: it.aiName })
  const base = Math.max(0.0001, (it.count ?? 1) * ({ S: 0.7, M: 1, L: 1.4 }[it.size ?? 'M']))
  const k = (count * { S: 0.7, M: 1, L: 1.4 }[size]) / base
  const r = (v: number) => Math.round(v * k * 10) / 10
  return { ...it, count, size, kcal: Math.round(it.kcal * k), protein: r(it.protein), carbs: r(it.carbs), fat: r(it.fat), grams: it.grams ? Math.round(it.grams * k) : undefined }
}

/** Turn one raw AI item into a Kairo item: user's past fix → AI's table id → name match → AI estimate. */
export function fromAi(raw: Record<string, unknown>, fixes: Record<string, string> = {}): FoodItem {
  const name = String(raw.name ?? 'Food')
  const count = Math.max(0.5, Math.round((Number(raw.count) || 1) * 2) / 2)
  const size = (['S', 'M', 'L'].includes(String(raw.size)) ? String(raw.size) : 'M') as Size
  const p = Number(raw.p) || undefined
  const alts: FoodAlt[] = (Array.isArray(raw.alternatives) ? raw.alternatives : [])
    .map((a: Record<string, unknown>) => ({ food: String(a.food_id ?? ''), name: String(a.name ?? ''), p: Number(a.p) || undefined }))
    .filter(a => foodById.has(a.food)).slice(0, 2)
  const fixed = fixes[name.trim().toLowerCase()]
  const id = (fixed && foodById.has(fixed) && fixed) || (foodById.has(String(raw.food_id)) && String(raw.food_id)) || matchFood(name)?.id
  if (id) {
    const it = tableItem(id, count, size, { p, alts: alts.filter(a => a.food !== id), aiName: name })
    return fixed ? { ...it, p: 1 } : it
  }
  return {
    name, aiName: name, count, size, src: 'ai', p, alts,
    grams: Number(raw.grams) || undefined, kcal: Math.max(0, Number(raw.kcal) || 0), protein: Math.max(0, Number(raw.protein) || 0),
    carbs: Math.max(0, Number(raw.carbs) || 0), fat: Math.max(0, Number(raw.fat) || 0),
  }
}
