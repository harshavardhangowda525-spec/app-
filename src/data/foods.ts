/**
 * Kairo Indian nutrition table — standard home portions.
 * Values are per ONE unit at size M (medium), compiled from IFCT 2017 (NIN) composition data and
 * standard Indian recipe references; cooked dishes assume typical home oil/ghee. Size S = ×0.7, L = ×1.4.
 * The photo AI only names the food and counts it; Kairo does the maths from this table.
 */
export type FoodUnit = 'piece' | 'bowl' | 'cup' | 'plate' | 'glass' | 'tbsp' | 'tsp' | 'scoop' | 'slice' | 'serving'
export interface FoodDef { id: string; name: string; emoji: string; unit: FoodUnit; g: number; kcal: number; p: number; c: number; f: number; alias?: string }

const F = (id: string, name: string, emoji: string, unit: FoodUnit, g: number, kcal: number, p: number, c: number, f: number, alias = ''): FoodDef =>
  ({ id, name, emoji, unit, g, kcal, p, c, f, alias })

export const FOODS: FoodDef[] = [
  // ---- breads ----
  F('chapati', 'Chapati / roti', '🫓', 'piece', 40, 110, 3, 18, 3, 'roti phulka wheat'),
  F('phulka', 'Phulka (no ghee)', '🫓', 'piece', 30, 70, 2, 14, 0.5, 'fulka'),
  F('ghee-roti', 'Roti with ghee', '🫓', 'piece', 45, 150, 3, 18, 7),
  F('paratha', 'Plain paratha', '🥞', 'piece', 80, 220, 4, 30, 9, 'parantha'),
  F('aloo-paratha', 'Aloo paratha', '🥞', 'piece', 120, 290, 6, 40, 11),
  F('paneer-paratha', 'Paneer paratha', '🥞', 'piece', 130, 330, 11, 36, 15),
  F('gobi-paratha', 'Gobi paratha', '🥞', 'piece', 120, 260, 6, 36, 10),
  F('thepla', 'Methi thepla', '🫓', 'piece', 50, 140, 4, 20, 5),
  F('naan', 'Plain naan', '🫓', 'piece', 90, 260, 8, 45, 5),
  F('butter-naan', 'Butter naan', '🫓', 'piece', 100, 310, 8, 45, 10),
  F('garlic-naan', 'Garlic naan', '🫓', 'piece', 100, 300, 8, 46, 9),
  F('tandoori-roti', 'Tandoori roti', '🫓', 'piece', 70, 200, 6, 38, 2),
  F('rumali-roti', 'Rumali roti', '🫓', 'piece', 50, 130, 4, 24, 2),
  F('kulcha', 'Kulcha', '🫓', 'piece', 90, 260, 7, 44, 6),
  F('puri', 'Puri', '🫓', 'piece', 25, 100, 2, 11, 6, 'poori'),
  F('bhatura', 'Bhatura', '🫓', 'piece', 80, 290, 6, 37, 13),
  F('bajra-roti', 'Bajra roti', '🫓', 'piece', 50, 150, 4, 25, 4),
  F('jowar-roti', 'Jowar roti / bhakri', '🫓', 'piece', 50, 140, 4, 27, 2),
  F('makki-roti', 'Makki ki roti', '🫓', 'piece', 60, 180, 3, 28, 7),
  F('bread', 'Bread slice (white)', '🍞', 'slice', 25, 66, 2, 13, 1),
  F('brown-bread', 'Brown bread slice', '🍞', 'slice', 28, 70, 3, 12, 1),
  F('pav', 'Pav', '🍞', 'piece', 40, 110, 3, 20, 2),
  // ---- south Indian ----
  F('idli', 'Idli', '⚪', 'piece', 40, 58, 2, 12, 0.3),
  F('dosa', 'Plain dosa', '🫔', 'piece', 90, 170, 4, 28, 5),
  F('masala-dosa', 'Masala dosa', '🫔', 'piece', 220, 360, 7, 50, 15),
  F('rava-dosa', 'Rava dosa', '🫔', 'piece', 100, 220, 4, 30, 9),
  F('uttapam', 'Uttapam', '🥞', 'piece', 130, 230, 6, 36, 7),
  F('appam', 'Appam', '⚪', 'piece', 60, 120, 2, 24, 1),
  F('pesarattu', 'Pesarattu', '🥞', 'piece', 100, 180, 9, 24, 5),
  F('medu-vada', 'Medu vada', '🍩', 'piece', 45, 140, 4, 14, 8, 'vada'),
  F('upma', 'Upma', '🥣', 'bowl', 200, 250, 6, 38, 8),
  F('pongal', 'Ven pongal', '🥣', 'bowl', 200, 300, 8, 40, 12),
  F('sambar', 'Sambar', '🍲', 'bowl', 150, 110, 5, 16, 3),
  F('rasam', 'Rasam', '🍲', 'bowl', 150, 60, 2, 9, 2),
  F('coconut-chutney', 'Coconut chutney', '🥥', 'tbsp', 30, 70, 1, 3, 6),
  F('tomato-chutney', 'Tomato chutney', '🍅', 'tbsp', 30, 40, 1, 5, 2),
  F('curd-rice', 'Curd rice', '🍚', 'bowl', 200, 250, 7, 36, 8),
  F('lemon-rice', 'Lemon rice', '🍋', 'bowl', 200, 280, 5, 45, 9),
  F('bisibele', 'Bisi bele bath', '🍲', 'bowl', 250, 320, 10, 50, 9),
  F('puttu', 'Puttu', '⚪', 'serving', 120, 180, 4, 38, 1),
  F('idiyappam', 'Idiyappam', '⚪', 'piece', 40, 70, 1, 15, 0.2),
  F('poha', 'Poha', '🍛', 'plate', 200, 250, 5, 45, 6),
  F('sabudana-khichdi', 'Sabudana khichdi', '🍛', 'plate', 200, 330, 4, 52, 12),
  F('dhokla', 'Dhokla', '🟨', 'piece', 40, 65, 3, 10, 1.5),
  // ---- rice ----
  F('rice', 'Steamed rice', '🍚', 'cup', 150, 195, 4, 42, 0.5, 'chawal white rice'),
  F('brown-rice', 'Brown rice', '🍚', 'cup', 150, 165, 4, 34, 1.3),
  F('jeera-rice', 'Jeera rice', '🍚', 'cup', 150, 240, 4, 42, 6),
  F('pulao', 'Veg pulao', '🍚', 'cup', 180, 260, 5, 42, 8),
  F('veg-biryani', 'Veg biryani', '🍛', 'plate', 300, 350, 8, 52, 12),
  F('chicken-biryani', 'Chicken biryani', '🍛', 'plate', 350, 450, 22, 52, 16),
  F('mutton-biryani', 'Mutton biryani', '🍛', 'plate', 350, 500, 24, 50, 22),
  F('egg-biryani', 'Egg biryani', '🍛', 'plate', 330, 420, 16, 52, 15),
  F('khichdi', 'Khichdi', '🥣', 'bowl', 200, 220, 8, 36, 5),
  F('fried-rice', 'Veg fried rice', '🍚', 'plate', 250, 330, 7, 48, 12),
  F('dal-chawal', 'Dal chawal', '🍛', 'plate', 350, 380, 13, 66, 6),
  // ---- dal / legumes ----
  F('dal-tadka', 'Dal tadka (toor)', '🍲', 'bowl', 150, 200, 9, 24, 7, 'toor dal arhar dal yellow dal'),
  F('moong-dal', 'Moong dal', '🍲', 'bowl', 150, 150, 9, 22, 3),
  F('masoor-dal', 'Masoor dal', '🍲', 'bowl', 150, 150, 9, 23, 3),
  F('chana-dal', 'Chana dal', '🍲', 'bowl', 150, 200, 10, 28, 5),
  F('dal-makhani', 'Dal makhani', '🍲', 'bowl', 150, 280, 10, 26, 15),
  F('rajma', 'Rajma curry', '🫘', 'bowl', 150, 220, 10, 28, 7, 'kidney beans'),
  F('chole', 'Chole / chana masala', '🫘', 'bowl', 150, 240, 10, 32, 8, 'chickpea'),
  F('kadhi', 'Kadhi', '🍲', 'bowl', 150, 160, 6, 12, 9),
  F('sprouts', 'Moong sprouts', '🌱', 'bowl', 100, 120, 9, 20, 1),
  F('boiled-chana', 'Boiled chana', '🫘', 'bowl', 100, 165, 9, 27, 3),
  F('soya-curry', 'Soya chunks curry', '🫘', 'bowl', 150, 220, 20, 14, 9),
  // ---- veg curries ----
  F('mixed-veg', 'Mixed veg sabzi', '🥘', 'bowl', 150, 140, 4, 14, 8),
  F('aloo-sabzi', 'Aloo sabzi', '🥔', 'bowl', 150, 180, 3, 24, 8),
  F('aloo-gobi', 'Aloo gobi', '🥘', 'bowl', 150, 160, 4, 18, 8),
  F('aloo-matar', 'Aloo matar', '🥘', 'bowl', 150, 200, 5, 24, 9),
  F('bhindi', 'Bhindi masala', '🥒', 'bowl', 120, 140, 3, 12, 9, 'okra lady finger'),
  F('baingan-bharta', 'Baingan bharta', '🍆', 'bowl', 150, 130, 3, 12, 8),
  F('lauki', 'Lauki sabzi', '🥒', 'bowl', 150, 90, 2, 10, 5),
  F('cabbage', 'Cabbage sabzi', '🥬', 'bowl', 150, 110, 3, 10, 7),
  F('mushroom', 'Mushroom masala', '🍄', 'bowl', 150, 150, 5, 10, 10),
  F('veg-korma', 'Veg korma', '🥘', 'bowl', 150, 220, 5, 16, 15),
  F('saag', 'Sarson ka saag', '🥬', 'bowl', 150, 180, 5, 12, 12),
  F('pav-bhaji-bhaji', 'Pav bhaji (bhaji only)', '🥘', 'bowl', 200, 280, 6, 34, 14),
  F('malai-kofta', 'Malai kofta', '🥘', 'bowl', 180, 380, 9, 24, 28),
  // ---- paneer ----
  F('paneer-butter-masala', 'Paneer butter masala', '🧀', 'bowl', 150, 325, 18, 12, 23),
  F('palak-paneer', 'Palak paneer', '🧀', 'bowl', 150, 280, 13, 10, 21),
  F('kadai-paneer', 'Kadai paneer', '🧀', 'bowl', 150, 300, 16, 12, 21),
  F('matar-paneer', 'Matar paneer', '🧀', 'bowl', 150, 280, 14, 14, 19),
  F('shahi-paneer', 'Shahi paneer', '🧀', 'bowl', 150, 360, 14, 14, 28),
  F('paneer-bhurji', 'Paneer bhurji', '🧀', 'bowl', 150, 300, 18, 6, 23),
  F('paneer-tikka', 'Paneer tikka (6 pc)', '🧀', 'serving', 150, 330, 20, 8, 24),
  F('paneer-raw', 'Paneer (raw)', '🧀', 'serving', 100, 265, 18, 4, 20),
  F('tofu', 'Tofu', '⬜', 'serving', 100, 145, 15, 3, 8),
  // ---- eggs ----
  F('boiled-egg', 'Boiled egg', '🥚', 'piece', 50, 78, 6, 0.6, 5),
  F('egg-white', 'Egg white', '🥚', 'piece', 33, 17, 3.6, 0.2, 0),
  F('fried-egg', 'Fried egg', '🍳', 'piece', 50, 90, 6, 0.4, 7),
  F('omelette', 'Omelette (2 eggs)', '🍳', 'piece', 120, 190, 13, 2, 15),
  F('egg-bhurji', 'Egg bhurji (2 eggs)', '🍳', 'bowl', 120, 200, 13, 3, 15),
  F('egg-curry', 'Egg curry (2 eggs)', '🥚', 'bowl', 200, 260, 14, 8, 19),
  F('bread-omelette', 'Bread omelette', '🥪', 'serving', 160, 270, 14, 28, 11),
  // ---- non-veg ----
  F('chicken-curry', 'Chicken curry', '🍗', 'bowl', 200, 280, 24, 8, 17),
  F('butter-chicken', 'Butter chicken', '🍗', 'bowl', 200, 400, 26, 12, 28),
  F('chicken-tikka-masala', 'Chicken tikka masala', '🍗', 'bowl', 200, 360, 27, 12, 22),
  F('tandoori-chicken', 'Tandoori chicken (2 pc)', '🍗', 'serving', 150, 260, 36, 4, 11),
  F('chicken-tikka', 'Chicken tikka (6 pc)', '🍢', 'serving', 120, 220, 30, 4, 9),
  F('chicken-breast', 'Grilled chicken breast', '🍗', 'serving', 100, 165, 31, 0, 4),
  F('mutton-curry', 'Mutton curry', '🍖', 'bowl', 200, 340, 26, 6, 24),
  F('keema', 'Keema', '🍖', 'bowl', 150, 320, 22, 6, 23),
  F('fish-curry', 'Fish curry', '🐟', 'bowl', 200, 240, 22, 6, 14),
  F('fish-fry', 'Fish fry', '🐟', 'piece', 100, 200, 20, 6, 11),
  F('prawn-curry', 'Prawn curry', '🦐', 'bowl', 200, 230, 20, 8, 13),
  // ---- dairy & fats ----
  F('curd', 'Curd / dahi', '🥣', 'bowl', 150, 95, 5, 7, 5, 'yogurt'),
  F('raita', 'Raita', '🥣', 'bowl', 150, 110, 5, 9, 6),
  F('milk', 'Milk (toned)', '🥛', 'glass', 250, 150, 8, 12, 8),
  F('lassi', 'Sweet lassi', '🥤', 'glass', 300, 250, 8, 40, 6),
  F('chaas', 'Buttermilk / chaas', '🥛', 'glass', 250, 60, 3, 6, 2),
  F('chai', 'Chai (milk tea)', '☕', 'cup', 150, 100, 3, 12, 4, 'tea'),
  F('coffee', 'Coffee with milk', '☕', 'cup', 150, 90, 3, 10, 4),
  F('cheese-slice', 'Cheese slice', '🧀', 'slice', 20, 65, 4, 1, 5),
  F('ghee', 'Ghee', '🧈', 'tsp', 5, 45, 0, 0, 5),
  F('butter', 'Butter', '🧈', 'tsp', 5, 36, 0, 0, 4),
  F('oil', 'Cooking oil (extra)', '🫗', 'tsp', 5, 45, 0, 0, 5),
  // ---- breakfast / gym ----
  F('oats', 'Oats with milk', '🥣', 'bowl', 250, 310, 14, 42, 9),
  F('cornflakes', 'Cornflakes with milk', '🥣', 'bowl', 230, 250, 8, 45, 4),
  F('peanut-butter', 'Peanut butter', '🥜', 'tbsp', 16, 95, 4, 3, 8),
  F('whey', 'Whey protein (scoop)', '🥤', 'scoop', 30, 120, 24, 3, 2),
  F('protein-shake', 'Protein shake (whey + milk)', '🥤', 'glass', 330, 310, 34, 18, 11),
  F('banana-shake', 'Banana shake', '🥤', 'glass', 300, 250, 9, 40, 6),
  F('soya-chunks', 'Soya chunks (dry)', '🫘', 'serving', 50, 172, 26, 16, 1),
  F('almonds', 'Almonds (10)', '🌰', 'serving', 14, 80, 3, 3, 7),
  F('cashews', 'Cashews (10)', '🌰', 'serving', 15, 90, 3, 5, 7),
  F('peanuts', 'Roasted peanuts', '🥜', 'serving', 30, 170, 7, 5, 14),
  // ---- fruit ----
  F('banana', 'Banana', '🍌', 'piece', 118, 105, 1.3, 27, 0.4),
  F('apple', 'Apple', '🍎', 'piece', 180, 95, 0.5, 25, 0.3),
  F('mango', 'Mango', '🥭', 'cup', 165, 100, 1.4, 25, 0.6),
  F('orange', 'Orange', '🍊', 'piece', 130, 62, 1.2, 15, 0.2),
  F('papaya', 'Papaya', '🍈', 'bowl', 150, 60, 0.7, 15, 0.4),
  F('watermelon', 'Watermelon', '🍉', 'bowl', 150, 46, 0.9, 11, 0.2),
  F('grapes', 'Grapes', '🍇', 'cup', 150, 100, 1, 27, 0.2),
  F('pomegranate', 'Pomegranate', '🍎', 'cup', 170, 145, 3, 33, 2),
  F('guava', 'Guava', '🍐', 'piece', 100, 68, 2.5, 14, 1),
  F('dates', 'Dates (4)', '🌴', 'serving', 32, 95, 1, 24, 0),
  // ---- snacks & street food ----
  F('samosa', 'Samosa', '🥟', 'piece', 100, 260, 4, 30, 14),
  F('kachori', 'Kachori', '🥟', 'piece', 60, 190, 4, 22, 10),
  F('pakora', 'Pakora (5 pc)', '🍤', 'serving', 100, 250, 6, 24, 15, 'bhaji pakoda'),
  F('vada-pav', 'Vada pav', '🍔', 'piece', 150, 290, 7, 42, 11),
  F('bhel', 'Bhel puri', '🥗', 'plate', 150, 280, 6, 45, 9),
  F('pani-puri', 'Pani puri (6)', '🥟', 'plate', 120, 180, 4, 30, 6, 'golgappa'),
  F('momos', 'Veg momos (6)', '🥟', 'plate', 180, 240, 7, 36, 7),
  F('chicken-momos', 'Chicken momos (6)', '🥟', 'plate', 180, 280, 14, 30, 11),
  F('maggi', 'Instant noodles (1 pack)', '🍜', 'plate', 70, 310, 7, 43, 13, 'maggi'),
  F('sandwich', 'Veg sandwich', '🥪', 'piece', 150, 250, 7, 34, 9),
  F('grilled-cheese', 'Grilled cheese sandwich', '🥪', 'piece', 150, 340, 13, 32, 17),
  F('fries', 'French fries', '🍟', 'serving', 115, 300, 4, 38, 15),
  F('pizza', 'Pizza slice', '🍕', 'slice', 110, 280, 12, 32, 12),
  F('veg-burger', 'Veg burger', '🍔', 'piece', 180, 350, 9, 45, 15),
  F('chicken-burger', 'Chicken burger', '🍔', 'piece', 200, 420, 22, 40, 19),
  F('namkeen', 'Namkeen / mixture', '🥨', 'serving', 30, 160, 4, 14, 10),
  F('biscuits', 'Biscuits (2)', '🍪', 'serving', 16, 75, 1, 11, 3),
  // ---- sweets ----
  F('gulab-jamun', 'Gulab jamun', '🟤', 'piece', 50, 150, 2, 20, 7),
  F('rasgulla', 'Rasgulla', '⚪', 'piece', 60, 120, 2, 26, 1),
  F('jalebi', 'Jalebi (2)', '🥨', 'serving', 50, 150, 1, 30, 4),
  F('kheer', 'Kheer', '🍮', 'bowl', 150, 220, 6, 32, 8),
  F('halwa', 'Suji halwa', '🍮', 'bowl', 100, 300, 4, 40, 14),
  F('gajar-halwa', 'Gajar halwa', '🥕', 'bowl', 100, 300, 5, 36, 15),
  F('ladoo', 'Besan ladoo', '🟡', 'piece', 40, 180, 3, 20, 10),
  F('barfi', 'Barfi', '🟫', 'piece', 30, 140, 3, 18, 6),
  F('ice-cream', 'Ice cream (scoop)', '🍨', 'scoop', 70, 140, 2, 16, 7),
  F('chocolate', 'Chocolate (25 g)', '🍫', 'serving', 25, 135, 2, 15, 8),
  // ---- drinks ----
  F('cola', 'Soft drink (can)', '🥤', 'glass', 330, 140, 0, 35, 0),
  F('juice', 'Fruit juice', '🧃', 'glass', 250, 115, 1, 27, 0),
  F('sugarcane', 'Sugarcane juice', '🥤', 'glass', 250, 180, 0, 45, 0),
  F('coconut-water', 'Coconut water', '🥥', 'glass', 250, 45, 2, 9, 0),
  F('cold-coffee', 'Cold coffee', '🧋', 'glass', 300, 220, 6, 30, 8),
  // ---- sides ----
  F('salad', 'Green salad', '🥗', 'bowl', 100, 30, 1, 6, 0),
  F('onion-salad', 'Onion salad', '🧅', 'serving', 50, 20, 0.5, 4, 0),
  F('papad', 'Papad (roasted)', '🫓', 'piece', 12, 40, 2, 6, 0),
  F('fried-papad', 'Papad (fried)', '🫓', 'piece', 15, 70, 2, 6, 4),
  F('pickle', 'Pickle', '🫙', 'tsp', 10, 25, 0, 1, 2, 'achar'),
]

export const foodById = new Map(FOODS.map(f => [f.id, f]))
export type Size = 'S' | 'M' | 'L'
export const SIZE_MULT: Record<Size, number> = { S: 0.7, M: 1, L: 1.4 }
/** Units where S/M/L makes sense (the rest are counted). */
export const SIZED: FoodUnit[] = ['bowl', 'plate', 'cup', 'glass', 'serving']
export const countStep = (u: FoodUnit) => (u === 'piece' || u === 'slice' || u === 'scoop' || u === 'tsp' || u === 'tbsp' ? 1 : 0.5)
export const unitLabel = (u: FoodUnit, n: number) => {
  const one: Record<FoodUnit, string> = { piece: 'piece', bowl: 'bowl', cup: 'cup', plate: 'plate', glass: 'glass', tbsp: 'tbsp', tsp: 'tsp', scoop: 'scoop', slice: 'slice', serving: 'serving' }
  const w = one[u]; return n === 1 ? w : w === 'glass' ? 'glasses' : `${w}s`
}

/** Nutrition for `count` units of a food at a size. */
export function nutrition(f: FoodDef, count: number, size: Size = 'M') {
  const m = count * SIZE_MULT[size]
  const r = (v: number) => Math.round(v * m * 10) / 10
  return { grams: Math.round(f.g * m), kcal: Math.round(f.kcal * m), protein: r(f.p), carbs: r(f.c), fat: r(f.f) }
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

/** Search the table by name/alias (simple token scoring). */
export function searchFoods(q: string, limit = 20) {
  const t = norm(q).split(' ').filter(Boolean)
  if (!t.length) return []
  return FOODS.map(f => {
    const hay = norm(`${f.name} ${f.alias ?? ''} ${f.id.replace(/-/g, ' ')}`)
    let s = 0
    for (const w of t) { if (hay.split(' ').some(h => h.startsWith(w))) s += 2; else if (hay.includes(w)) s += 1 }
    if (hay.startsWith(t[0])) s += 1
    return { f, s }
  }).filter(x => x.s >= t.length).sort((a, b) => b.s - a.s).slice(0, limit).map(x => x.f)
}

/** Best table match for a free-text AI name, or undefined. */
export function matchFood(name: string) {
  const n = norm(name)
  const exact = FOODS.find(f => norm(f.name) === n || norm(f.name).split(' / ').includes(n) || f.id === n.replace(/ /g, '-'))
  if (exact) return exact
  // a common alias written exactly ("roti", "toor dal") beats partial name matches
  const alias = FOODS.find(f => (f.alias ?? '').toLowerCase().split(/\s{2,}|,/).some(a => a.trim() === n) || ` ${f.alias ?? ''} `.toLowerCase().includes(` ${n} `))
  return alias ?? searchFoods(name, 1)[0]
}

/** Compact list sent to the AI so it can answer with table ids. */
export const FOOD_CATALOG = FOODS.map(f => `${f.id}=${f.name} (${f.unit})`).join('; ')
