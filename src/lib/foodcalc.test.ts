import { describe, expect, it } from 'vitest'
import { FOODS, foodById, matchFood, nutrition, searchFoods } from '../data/foods'
import { fromAi, tableItem, withCount } from './foodcalc'

describe('nutrition table', () => {
  it('has ~150 unique foods with sane numbers (kcal ≈ 4p + 4c + 9f)', () => {
    expect(FOODS.length).toBeGreaterThanOrEqual(150)
    expect(new Set(FOODS.map(f => f.id)).size).toBe(FOODS.length)
    for (const f of FOODS) {
      const est = 4 * f.p + 4 * f.c + 9 * f.f
      expect(Math.abs(est - f.kcal) / Math.max(f.kcal, 40), f.id).toBeLessThan(0.3)
    }
  })
  it('chapati is always 110 kcal each; size scales bowls', () => {
    expect(nutrition(foodById.get('chapati')!, 3).kcal).toBe(330)
    const m = nutrition(foodById.get('paneer-butter-masala')!, 1, 'M').kcal
    expect(nutrition(foodById.get('paneer-butter-masala')!, 1, 'L').kcal).toBe(Math.round(m * 1.4))
  })
  it('search & match', () => {
    expect(searchFoods('naan').map(f => f.id)).toContain('butter-naan')
    expect(matchFood('Roti')?.id).toBe('chapati')
    expect(matchFood('toor dal')?.id).toBe('dal-tadka')
  })
})

describe('AI → Kairo items', () => {
  it('uses the table id, count and size from the AI', () => {
    const it = fromAi({ food_id: 'chapati', name: 'Chapati', count: 3, size: 'M', p: 0.82, alternatives: [{ food_id: 'phulka', name: 'Phulka', p: 0.11 }, { food_id: 'nope', name: 'x' }] })
    expect(it).toMatchObject({ food: 'chapati', count: 3, kcal: 330, src: 'table' })
    expect(it.alts?.map(a => a.food)).toEqual(['phulka'])
  })
  it('remembered fixes win over the AI', () => {
    const it = fromAi({ food_id: 'idli', name: 'Idli', count: 2 }, { idli: 'chapati' })
    expect(it.food).toBe('chapati'); expect(it.kcal).toBe(220)
  })
  it('unknown food falls back to AI estimate and scales with count', () => {
    const it = fromAi({ food_id: null, name: 'Zzqx special', count: 1, kcal: 200, protein: 10, carbs: 20, fat: 8 })
    expect(it.src).toBe('ai')
    expect(withCount(it, 2).kcal).toBe(400)
  })
  it('withCount recomputes table items', () => {
    expect(withCount(tableItem('rice', 1), 1.5).kcal).toBe(Math.round(195 * 1.5))
  })
})

describe('fix memory key', () => {
  it('keeps the AI’s original name so a later photo picks the fix', () => {
    const it = fromAi({ food_id: 'chapati', name: 'Chapati', count: 2 })
    expect(it.aiName).toBe('Chapati')
    const again = fromAi({ food_id: 'chapati', name: 'Chapati', count: 2 }, { [it.aiName!.toLowerCase()]: 'phulka' })
    expect(again.food).toBe('phulka')
  })
})
