// Generates 10 Christmas redesign concepts for Kairo, 8 screens each.
const fs = require('fs')
const path = require('path')
const OUT = __dirname

/* ---------------- icons (lucide-style strokes) ---------------- */
const P = {
  today: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18M9 15l2 2 4-4"/>',
  focus: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
  health: '<path d="M19.5 12.6 12 20l-7.5-7.4A5 5 0 0 1 12 6a5 5 0 0 1 7.5 6.6z"/><path d="M3 12h4l2-3 3 6 2-3h7"/>',
  business: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  insights: '<path d="M3 3v18h18"/><path d="M8 17V11M13 17V7M18 17v-4"/>',
  more: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  snow: '<path d="M12 2v20M4.9 7l14.2 10M4.9 17 19.1 7"/><path d="m9 4 3 2 3-2M9 20l3-2 3 2"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10a7 7 0 0 1-14 0M12 17v4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4.1 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.3.5 1.2 1.4 2.3 2.5 2.8z"/>',
  dumbbell: '<path d="M6.5 6.5h11M6.5 17.5h11M4 9v6M20 9v6M2 11v2M22 11v2M6.5 6.5v11M17.5 6.5v11"/>',
  book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v17H6.5A2.5 2.5 0 0 0 4 22.5"/><path d="M8 7h8"/>',
  play: '<path d="m7 4 13 8-13 8z"/>',
  pause: '<path d="M8 4v16M16 4v16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  water: '<path d="M12 2.7 6.3 8.4a8 8 0 1 0 11.4 0z"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
  trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  journal: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  tree: '<path d="m12 2-5 7h3l-4 6h4l-4 6h12l-4-6h4l-4-6h3z"/><path d="M12 21v1"/>',
  rupee: '<path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a5 5 0 0 0 0-10"/>',
  chev: '<path d="m9 18 6-6-6-6"/>',
}
const ic = (n, s = 18, sw = 1.9) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`

/* ---------------- shared helpers ---------------- */
const ring = (pct, size, sw, inner = '', cls = '') => {
  const r = (size - sw) / 2, c = 2 * Math.PI * r
  return `<div class="ring ${cls}" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${sw}" class="rt"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${sw}" class="rf" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><div class="ri">${inner}</div></div>`
}
const bar = (pct, cls = '') => `<div class="pbar ${cls}"><i style="width:${Math.round(pct * 100)}%"></i></div>`
const bars = (vals, labels, hi = -1) => `<div class="bars">${vals.map((v, i) => `<div class="bcol"><div class="bt"><i class="${i === hi ? 'hi' : ''}" style="height:${v}%"></i></div><span>${labels[i]}</span></div>`).join('')}</div>`

/* Christmas tree "day orb": bands light up as categories are done */
function treeOrb(lit = 4, total = 7) {
  const tiers = [[60, 34, 22], [60, 52, 34], [60, 72, 46], [60, 94, 58]]
  let s = `<svg class="tree" viewBox="0 0 120 150" width="150" height="180">`
  s += `<path class="tstar" d="m60 6 4 8.5 9.3 1.3-6.7 6.5 1.6 9.2L60 27l-8.2 4.5 1.6-9.2-6.7-6.5 9.3-1.3z"/>`
  tiers.forEach(([cx, y, w], i) => { s += `<path class="tt t${i}" d="M${cx} ${y - 14} L${cx + w} ${y + 22} L${cx - w} ${y + 22} Z"/>` })
  s += `<rect class="ttrunk" x="52" y="116" width="16" height="16" rx="3"/>`
  const ob = [[48, 52], [72, 58], [40, 76], [80, 82], [60, 70], [30, 102], [90, 104], [60, 96], [46, 110], [76, 112]]
  ob.slice(0, total).forEach(([x, y], i) => { s += `<circle class="orn ${i < lit ? 'on' : ''}" cx="${x}" cy="${y}" r="5.5"/>` })
  return s + `</svg>`
}
const wreath = (pct, size = 150) => {
  const r = size / 2 - 16, c = 2 * Math.PI * r
  let leaves = ''
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, x = size / 2 + Math.cos(a) * r, y = size / 2 + Math.sin(a) * r; leaves += `<ellipse cx="${x}" cy="${y}" rx="9" ry="4.5" transform="rotate(${(a * 180) / Math.PI + 60} ${x} ${y})" class="leaf ${i / 28 < pct ? 'on' : ''}"/>` }
  return `<svg class="wreath" width="${size}" height="${size}">${leaves}<path class="bow" d="M${size / 2 - 14} ${size - 12} l14 -8 14 8 -14 -4z"/></svg>`
}

/* ---------------- screens ---------------- */
const SCHED = [
  ['06:15', 'NIOS study session', 'Education', 'done'],
  ['07:45', 'Gym and cardio', 'Fitness', 'done'],
  ['09:15', 'Deep development work', 'Development', 'now'],
  ['11:30', 'Research', 'Research', ''],
  ['13:00', 'Cold calling & Instagram outreach', 'Business', ''],
  ['14:30', 'Client meetings & proposals', 'Business', ''],
]

function screens(t) {
  const X = t.copy
  const nav = (active) => {
    const items = [['today', 'Today'], ['focus', 'Focus'], ['health', 'Health'], ['business', 'Business'], ['insights', 'Insights'], ['more', 'More']]
    return `<nav class="nav nav-${t.nav}">${items.map(([k, l]) => `<div class="navi ${k === active ? 'on' : ''}">${ic(k, 20)}<span>${l}</span></div>`).join('')}</nav>`
  }
  const status = `<div class="sb"><span>9:41</span><span class="sbr">${t.statusDeco || ''}●●● ▮</span></div>`
  const head = (kicker, title, right = '') => `<header class="hdr"><div><div class="kick">${kicker}</div><h1>${title}</h1></div>${right}</header>`
  const wrap = (name, body, active) => `<div class="phone"><div class="scr scr-${name}">${t.decor ? t.decor(name) : ''}${status}<div class="body">${body}</div>${nav(active)}</div></div>`

  const hero = t.hero === 'tree' ? `<div class="orbwrap">${treeOrb(4, 7)}<div class="orbtxt"><b>4 of 7</b><span>${X.orb}</span></div></div>`
    : t.hero === 'wreath' ? `<div class="orbwrap wr">${wreath(0.58)}<div class="orbmid"><b>58</b><span>day score</span></div></div>`
    : `<div class="orbwrap">${ring(0.58, 150, 14, `<b>58</b><span>day score</span>`, 'big')}</div>`

  const today = wrap('today', `
    ${head('MON · 28 DEC · ' + X.season, X.greet, `<div class="iconbtn">${ic('mic')}</div>`)}
    <div class="card advent"><div class="adv-l">${ic(t.adventIcon || 'gift', 22)}</div><div class="adv-m"><b>${X.advent}</b><span>${X.adventSub}</span></div><div class="adv-r">4</div></div>
    <div class="card hero">${hero}
      <div class="kpis"><div><b>7/20</b><span>blocks done</span></div><div><b>12🔥</b><span>day streak</span></div><div><b>2h 10m</b><span>deep work</span></div></div>
    </div>
    <div class="sect">Up next</div>
    <div class="card list">${SCHED.map(([tm, ti, cat, st]) => `<div class="row ${st}"><span class="tm">${tm}</span><span class="dotc"></span><div class="rmain"><b>${ti}</b><span>${cat}${st === 'now' ? ' · in progress' : ''}</span></div>${st === 'done' ? `<span class="tick">${ic('check', 14, 2.6)}</span>` : st === 'now' ? `<span class="nowpill">NOW</span>` : ''}</div>`).join('')}</div>
  `, 'today')

  const focus = wrap('focus', `
    ${head('FOCUS · DEEP WORK', X.focusTitle)}
    <div class="card hero center">
      ${ring(0.35, 210, 12, `<div class="timer">42:18</div><span>of 2:00:00</span>`, 'big')}
      <div class="ftitle">Deep development work</div>
      <div class="segs">${[1, 1, 1, 0, 0, 0].map(v => `<i class="${v ? 'on' : ''}"></i>`).join('')}</div>
      <div class="ctrls"><div class="cb">${ic('plus')}</div><div class="cb main">${ic('pause', 22, 2.4)}</div><div class="cb">${ic('check')}</div></div>
    </div>
    <div class="card mini"><div class="mi">${ic('bell')}</div><div class="rmain"><b>Distractions blocked</b><span>Instagram, YouTube · until 11:15</span></div><div class="tgl on"><i></i></div></div>
    <div class="card mini"><div class="mi">${ic('sparkle')}</div><div class="rmain"><b>${X.focusAmb}</b><span>Ambient sound · 40%</span></div><div class="tgl on"><i></i></div></div>
  `, 'focus')

  const meals = [['Breakfast', 'Idli ×3 · sambar · chutney', 420, '8:10'], ['Lunch', 'Roti ×4 · paneer butter masala · dal', 780, '13:40'], ['Snack', 'Banana ×2 · peanut chikki', 360, '17:05'], [X.festMeal, 'Plum cake slice', 280, '18:20']]
  const health = wrap('health', `
    ${head('HEALTH · BULK MODE', X.healthTitle)}
    <div class="card hero row2">
      ${ring(0.71, 118, 11, `<b>1,840</b><span>/ 2,600 kcal</span>`)}
      <div class="macros">
        <div><label>Protein <em>92 / 130 g</em></label>${bar(0.71, 'p')}</div>
        <div><label>Carbs <em>248 / 330 g</em></label>${bar(0.75, 'c')}</div>
        <div><label>Fat <em>58 / 80 g</em></label>${bar(0.72, 'f')}</div>
      </div>
    </div>
    <div class="grid2"><div class="card tile">${ic('water')}<b>6 / 10</b><span>glasses</span></div><div class="card tile">${ic('moon')}<b>7h 20m</b><span>sleep · 86%</span></div></div>
    <div class="sect">Meals today <span class="addp">${ic('plus', 14, 2.4)} Log</span></div>
    <div class="card list">${meals.map(([m, d, k, tm]) => `<div class="row"><div class="mthumb">${m === X.festMeal ? '🎂' : m === 'Breakfast' ? '🍚' : m === 'Lunch' ? '🫓' : '🍌'}</div><div class="rmain"><b>${m} <i>${tm}</i></b><span>${d}</span></div><span class="kc">${k}</span></div>`).join('')}</div>
  `, 'health')

  const workouts = wrap('workouts', `
    ${head('WORKOUTS · CHEST + ABS', X.workTitle)}
    <div class="card hero row2">
      <div class="wkpi"><b>8,640</b><span>kg lifted this week</span>${bars([40, 65, 0, 80, 55, 92, 30], ['M', 'T', 'W', 'T', 'F', 'S', 'S'], 5)}</div>
    </div>
    <div class="card list ex">
      ${[['Bench press', '3 × 8 · 60 kg', 'PR +2.5 kg', 'weight'], ['Incline dumbbell press', '3 × 10 · 22 kg', '', 'weight'], ['Crunches', '3 × 15 reps', 'bodyweight', 'reps'], ['Plank', '0:45 · 0:50 · 0:40', 'timed', 'time'], ['Treadmill run', '20 min · 3.2 km', '6:15 /km', 'cardio']].map(([n, s, tag, m]) => `<div class="row"><div class="exi">${ic(m === 'cardio' ? 'flame' : m === 'time' ? 'focus' : 'dumbbell', 18)}</div><div class="rmain"><b>${n}</b><span>${s}</span></div>${tag ? `<span class="tag">${tag}</span>` : ''}</div>`).join('')}
    </div>
    <div class="btn">${ic('plus', 16, 2.4)} ${X.workCta}</div>
  `, 'more')

  const leads = [['Physio clinic · Jayanagar', 'Proposal sent · ₹24,000', 'warm'], ['Café · Indiranagar', 'Follow-up call today 4 PM', 'hot'], ['Dental studio · HSR', 'New lead from Instagram', 'new'], ['Gym · Koramangala', 'Meeting Tue 11 AM', 'warm']]
  const business = wrap('business', `
    ${head('BUSINESS · CRM', X.bizTitle)}
    <div class="card hero">
      <div class="revrow"><div><span class="lbl">December revenue</span><b class="big">₹48,000</b><span class="lbl">of ₹1,20,000 goal</span></div>${ring(0.4, 70, 8, '<b>40%</b>')}</div>
      ${bar(0.4, 'cane')}
    </div>
    <div class="pipe">${[['Leads', 18], ['Contacted', 9], ['Meeting', 4], ['Won', 2]].map(([l, n], i) => `<div class="pstage s${i}"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
    <div class="sect">${X.bizList}</div>
    <div class="card list">${leads.map(([n, s, h]) => `<div class="row"><div class="av">${n[0]}</div><div class="rmain"><b>${n}</b><span>${s}</span></div><span class="heat ${h}">${h}</span></div>`).join('')}</div>
  `, 'business')

  const subj = [['English', 0.62], ['Mathematics', 0.41], ['Business Studies', 0.55], ['Economics', 0.38], ['Data Entry Ops', 0.7]]
  const study = wrap('study', `
    ${head('STUDY · NIOS', X.studyTitle)}
    <div class="card hero row2">${ring(0.53, 104, 10, '<b>53%</b><span>syllabus</span>')}<div class="exam"><span class="lbl">Next exam</span><b>Mathematics</b><span class="lbl">in 46 days · Feb 12</span><div class="chip">${ic('book', 13)} Ch 7 · Coordinate geometry</div></div></div>
    <div class="card list subj">${subj.map(([n, p]) => `<div class="srow"><div class="sl"><b>${n}</b><em>${Math.round(p * 100)}%</em></div>${bar(p)}</div>`).join('')}</div>
    <div class="card mini"><div class="mi">${ic('focus')}</div><div class="rmain"><b>${X.studyNote}</b><span>Tomorrow 06:15 · 60 min</span></div>${ic('chev', 16)}</div>
  `, 'more')

  const heat = Array.from({ length: 35 }, (_, i) => [3, 2, 4, 1, 3, 4, 2, 0, 3, 4, 4, 2, 1, 3, 4, 3, 2, 4, 4, 3, 1, 2, 4, 3, 4, 4, 2, 3, 4, 3, 4, 2, 0, 0, 0][i])
  const insights = wrap('insights', `
    ${head('INSIGHTS · THIS WEEK', X.insTitle)}
    <div class="card hero">${bars([62, 80, 45, 90, 74, 85, 35], ['M', 'T', 'W', 'T', 'F', 'S', 'S'], 3)}<div class="kpis"><div><b>71%</b><span>completion</span></div><div><b>+9%</b><span>vs last week</span></div><div><b>Thu</b><span>best day</span></div></div></div>
    <div class="sect">December</div>
    <div class="card hmap">${heat.map(v => `<i class="h${v}"></i>`).join('')}</div>
    <div class="card mini vault"><div class="mi">${ic('gift')}</div><div class="rmain"><b>${X.vault}</b><span>23 earned this month · 4 rare</span></div>${ic('chev', 16)}</div>
  `, 'insights')

  const tiles = [['trend', 'Trading'], ['journal', 'Journal'], ['book', 'Reading'], ['sparkle', 'Manifest'], ['dumbbell', 'Workouts'], ['book', 'Study'], ['star', 'Future You'], ['gift', X.vaultShort], ['play', 'Week Story'], ['bell', 'Reminders'], ['tree', X.moreXmas], ['settings', 'Settings']]
  const more = wrap('more', `
    ${head('EVERYTHING ELSE', X.moreTitle)}
    <div class="card hero greet"><div class="avbig">H${t.hat ? '<span class="hat">🎅</span>' : ''}</div><div class="rmain"><b>Harsha</b><span>${X.profile}</span></div></div>
    <div class="tiles">${tiles.map(([i, l]) => `<div class="tile2">${ic(i, 22)}<span>${l}</span></div>`).join('')}</div>
    <div class="card mini"><div class="mi">${ic('snow')}</div><div class="rmain"><b>${X.themeToggle}</b><span>Turns off on 6 Jan</span></div><div class="tgl on"><i></i></div></div>
  `, 'more')

  return [['Today', today], ['Focus', focus], ['Health', health], ['Workouts', workouts], ['Business', business], ['Study', study], ['Insights', insights], ['More', more]]
}

/* ---------------- base CSS (structure) ---------------- */
const BASE = `
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--page);font-family:var(--font);color:var(--ink);padding:40px 44px 50px}
.top{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:28px;gap:30px}
.top h2{font-family:var(--display);font-size:44px;line-height:1.05;color:var(--pageInk);letter-spacing:var(--dls,-.02em)}
.top .no{font:600 13px/1 var(--font);letter-spacing:.16em;color:var(--pageMute);text-transform:uppercase;margin-bottom:10px}
.top p{color:var(--pageMute);font-size:15px;max-width:620px;margin-top:10px;line-height:1.5}
.ref{background:var(--refBg);color:var(--pageInk);border:1px solid var(--refBd);border-radius:14px;padding:14px 18px;min-width:300px;font-size:13px;line-height:1.55}
.ref b{font-size:15px;display:block}.ref .st{color:var(--pageMute)}
.sw{display:flex;gap:6px;margin-top:10px}.sw i{width:26px;height:26px;border-radius:8px;border:1px solid rgba(128,128,128,.25)}
.grid{display:grid;grid-template-columns:repeat(4,360px);gap:34px 36px;justify-content:center}
.lab{font:600 12px/1 var(--font);letter-spacing:.18em;text-transform:uppercase;color:var(--pageMute);margin:0 0 10px 6px}
.phone{width:360px;height:760px;border-radius:46px;padding:9px;background:var(--bezel);box-shadow:0 30px 60px -25px rgba(0,0,0,.45)}
.scr{position:relative;width:100%;height:100%;border-radius:38px;overflow:hidden;background:var(--bg);color:var(--ink)}
.sb{display:flex;justify-content:space-between;padding:14px 26px 4px;font:600 13px var(--font);position:relative;z-index:3}
.sbr{opacity:.8;letter-spacing:1px;font-size:10px}
.body{position:relative;z-index:2;padding:6px 16px 100px;height:100%;overflow:hidden}
.hdr{display:flex;justify-content:space-between;align-items:flex-start;margin:6px 2px 12px}
.kick{font:700 10.5px/1 var(--font);letter-spacing:.14em;color:var(--mute);margin-bottom:6px}
.hdr h1{font-family:var(--display);font-size:var(--h1,26px);line-height:1.08;letter-spacing:var(--dls,-.02em)}
.iconbtn{width:42px;height:42px;border-radius:var(--rbtn,50%);display:grid;place-items:center;background:var(--accent);color:var(--onAccent)}
.card{background:var(--card);border:var(--cardBd);border-radius:var(--r);box-shadow:var(--shadow);padding:14px;margin-bottom:10px;position:relative;overflow:hidden}
.sect{display:flex;justify-content:space-between;align-items:center;font:700 11px var(--font);letter-spacing:.14em;text-transform:uppercase;color:var(--mute);margin:14px 4px 8px}
.addp{display:flex;align-items:center;gap:4px;color:var(--accent);letter-spacing:.06em}
.advent{display:flex;align-items:center;gap:12px;padding:12px 14px;background:var(--advBg,var(--card))}
.adv-l{width:40px;height:40px;border-radius:var(--rs);display:grid;place-items:center;background:var(--accent2);color:var(--onAccent2)}
.adv-m{flex:1}.adv-m b{display:block;font-size:14px}.adv-m span{font-size:12px;color:var(--mute)}
.adv-r{font-family:var(--display);font-size:30px;color:var(--accent);min-width:30px;text-align:center}
.orbwrap{display:flex;align-items:center;justify-content:center;gap:16px;position:relative;padding:4px 0}
.orbtxt b{display:block;font-family:var(--display);font-size:30px}.orbtxt span{font-size:12px;color:var(--mute)}
.orbmid{position:absolute;inset:0;display:grid;place-content:center;text-align:center}.orbmid b{font-family:var(--display);font-size:38px;display:block}.orbmid span{font-size:11px;color:var(--mute)}
.ring{position:relative;flex:none}.ring svg{display:block}.rt{stroke:var(--track)}.rf{stroke:var(--accent)}
.ri{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
.ri b{font-family:var(--display);font-size:20px;display:block}.ri span{font-size:10.5px;color:var(--mute)}
.ring.big .ri b{font-size:38px}
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:12px;border-top:var(--divider);padding-top:12px;text-align:center}
.kpis b{display:block;font-family:var(--display);font-size:17px}.kpis span{font-size:10.5px;color:var(--mute)}
.list{padding:4px 12px}
.row{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:var(--divider)}.row:last-child{border-bottom:0}
.rmain{flex:1;min-width:0}.rmain b{display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rmain b i{font-style:normal;font-weight:500;color:var(--mute);font-size:11px;margin-left:4px}
.rmain span{font-size:11.5px;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.tm{font:600 11.5px var(--mono,var(--font));color:var(--mute);width:38px}
.dotc{width:9px;height:9px;border-radius:50%;border:2px solid var(--track);flex:none}
.row.done .dotc{background:var(--ok);border-color:var(--ok)}.row.done .rmain b{opacity:.55;text-decoration:line-through}
.row.now{background:var(--nowBg);margin:0 -12px;padding:9px 12px;border-radius:var(--rs)}.row.now .dotc{border-color:var(--accent);background:var(--accent)}
.tick{color:var(--ok)}.nowpill{font:800 9.5px var(--font);letter-spacing:.1em;background:var(--accent);color:var(--onAccent);padding:4px 7px;border-radius:var(--rpill,99px)}
.center{display:flex;flex-direction:column;align-items:center;text-align:center;padding:22px 14px}
.timer{font-family:var(--mono,var(--display));font-size:44px;font-weight:700;letter-spacing:-.02em}
.ftitle{margin-top:14px;font-weight:600;font-size:15px}
.segs{display:flex;gap:5px;margin:12px 0 16px}.segs i{width:26px;height:6px;border-radius:3px;background:var(--track)}.segs i.on{background:var(--accent)}
.ctrls{display:flex;gap:16px;align-items:center}.cb{width:48px;height:48px;border-radius:var(--rbtn,50%);display:grid;place-items:center;background:var(--soft);color:var(--ink)}.cb.main{width:66px;height:66px;background:var(--accent);color:var(--onAccent)}
.mini{display:flex;align-items:center;gap:12px;padding:12px 14px}
.mi{width:38px;height:38px;border-radius:var(--rs);display:grid;place-items:center;background:var(--soft);color:var(--accent);flex:none}
.tgl{width:40px;height:24px;border-radius:99px;background:var(--track);position:relative;flex:none}.tgl i{position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3)}.tgl.on{background:var(--ok)}.tgl.on i{left:19px}
.row2{display:flex;gap:16px;align-items:center}
.macros{flex:1;display:flex;flex-direction:column;gap:10px}.macros label{display:flex;justify-content:space-between;font-size:12px;font-weight:600;margin-bottom:5px}.macros em{font-style:normal;color:var(--mute);font-weight:500}
.pbar{height:8px;border-radius:var(--rpbar,99px);background:var(--track);overflow:hidden}.pbar i{display:block;height:100%;border-radius:inherit;background:var(--accent)}
.pbar.p i{background:var(--accent)}.pbar.c i{background:var(--accent2)}.pbar.f i{background:var(--accent3,var(--ok))}
.pbar.cane i{background:repeating-linear-gradient(-45deg,var(--accent) 0 8px,#fff 8px 16px)}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tile{display:flex;flex-direction:column;gap:2px;margin:0}.tile .ic{color:var(--accent);margin-bottom:6px}.tile b{font-family:var(--display);font-size:20px}.tile span{font-size:11px;color:var(--mute)}
.mthumb{width:40px;height:40px;border-radius:var(--rs);background:var(--soft);display:grid;place-items:center;font-size:20px;flex:none}
.kc{font:700 13px var(--mono,var(--font))}
.wkpi{flex:1}.wkpi>b{font-family:var(--display);font-size:28px;display:block}.wkpi>span{font-size:11.5px;color:var(--mute)}
.bars{display:flex;gap:8px;align-items:flex-end;height:118px;margin-top:10px}.bcol{flex:1;display:flex;flex-direction:column;align-items:center;gap:5px;height:100%}
.bt{flex:1;width:100%;display:flex;align-items:flex-end;background:var(--barTrack,transparent);border-radius:var(--rbar,6px)}.bt i{display:block;width:100%;border-radius:var(--rbar,6px);background:var(--track2,var(--track))}.bt i.hi{background:var(--accent)}
.bcol span{font-size:10px;color:var(--mute);font-weight:600}
.exi{width:36px;height:36px;border-radius:var(--rs);background:var(--soft);color:var(--accent);display:grid;place-items:center;flex:none}
.tag{font:700 9.5px var(--font);letter-spacing:.06em;text-transform:uppercase;padding:4px 7px;border-radius:var(--rpill,99px);background:var(--soft);color:var(--accent)}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;background:var(--accent);color:var(--onAccent);font-weight:700;font-size:14px;padding:14px;border-radius:var(--rbtnw,var(--r))}
.revrow{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.revrow .big{font-family:var(--display);font-size:30px;display:block;margin:2px 0}
.lbl{font-size:11.5px;color:var(--mute);display:block}
.pipe{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:4px}
.pstage{background:var(--card);border:var(--cardBd);border-radius:var(--rs);padding:10px 6px;text-align:center;box-shadow:var(--shadow)}.pstage b{font-family:var(--display);font-size:22px;display:block}.pstage span{font-size:10px;color:var(--mute);font-weight:600}
.pstage.s3{background:var(--accent);color:var(--onAccent)}.pstage.s3 span{color:inherit;opacity:.8}
.av{width:36px;height:36px;border-radius:var(--rav,50%);display:grid;place-items:center;font-weight:800;background:var(--soft);color:var(--accent);flex:none}
.heat{font:700 9.5px var(--font);text-transform:uppercase;letter-spacing:.06em;padding:4px 7px;border-radius:var(--rpill,99px)}
.heat.hot{background:var(--accent);color:var(--onAccent)}.heat.warm{background:var(--soft);color:var(--accent)}.heat.new{background:var(--soft);color:var(--ok)}
.exam{flex:1}.exam b{font-family:var(--display);font-size:20px;display:block;margin:2px 0}
.chip{display:inline-flex;align-items:center;gap:5px;margin-top:8px;font-size:11px;font-weight:600;background:var(--soft);color:var(--accent);padding:5px 9px;border-radius:var(--rpill,99px)}
.subj{padding:12px 14px;display:flex;flex-direction:column;gap:11px}.sl{display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px}.sl em{font-style:normal;color:var(--mute);font-weight:600}
.hmap{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;padding:12px}
.hmap i{aspect-ratio:1;border-radius:var(--rheat,5px);background:var(--track)}
.hmap i.h1{background:color-mix(in srgb,var(--heatC,var(--accent)) 30%,var(--track))}.hmap i.h2{background:color-mix(in srgb,var(--heatC,var(--accent)) 55%,var(--track))}.hmap i.h3{background:color-mix(in srgb,var(--heatC,var(--accent)) 78%,var(--track))}.hmap i.h4{background:var(--heatC,var(--accent))}
.greet{display:flex;align-items:center;gap:14px}.avbig{width:54px;height:54px;border-radius:var(--rav,50%);background:var(--accent);color:var(--onAccent);display:grid;place-items:center;font:800 22px var(--display);position:relative}
.hat{position:absolute;top:-16px;right:-10px;font-size:24px;transform:rotate(18deg)}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}
.tile2{background:var(--card);border:var(--cardBd);box-shadow:var(--shadow);border-radius:var(--rs);padding:13px 6px;display:flex;flex-direction:column;align-items:center;gap:7px;font-size:11.5px;font-weight:600}.tile2 .ic{color:var(--accent)}
.nav{position:absolute;left:0;right:0;bottom:0;z-index:5;display:flex;justify-content:space-around;padding:10px 8px 22px;background:var(--navBg);border-top:var(--navBd,0)}
.navi{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10px;font-weight:600;color:var(--mute);padding:6px 8px;border-radius:14px}
.navi.on{color:var(--navOn,var(--accent))}
.nav-float{left:12px;right:12px;bottom:14px;border-radius:26px;padding:8px 6px;box-shadow:0 10px 30px -10px rgba(0,0,0,.5)}
.nav-float .navi.on{background:var(--soft)}
.nav-pill .navi.on{background:var(--pillOn,var(--soft));border-radius:99px;padding:6px 14px}
.nav-dock{left:50px;right:50px;bottom:16px;border-radius:99px;padding:8px}.nav-dock .navi span{display:none}.nav-dock .navi.on{background:var(--accent);color:var(--onAccent);border-radius:99px}
/* tree */
.tree .tt{fill:var(--treeC)}.tree .t1{fill:var(--treeC2,var(--treeC))}.tree .t3{fill:var(--treeC2,var(--treeC))}
.tree .ttrunk{fill:var(--trunk,#7a4a2a)}.tree .tstar{fill:var(--starC)}
.tree .orn{fill:var(--ornOff);stroke:var(--ornStroke,none)}.tree .orn.on{fill:var(--ornOn);filter:var(--ornGlow,none)}
.wreath .leaf{fill:var(--track)}.wreath .leaf.on{fill:var(--treeC)}.wreath .bow{fill:var(--accent)}
`

/* ---------------- decorations ---------------- */
const snow = (n = 26, op = 0.55) => {
  let s = '<div class="snow" aria-hidden="true">'
  for (let i = 0; i < n; i++) { const x = (i * 37) % 100, y = (i * 53) % 100, sz = 2 + (i % 3), d = 6 + (i % 5) * 2; s += `<i style="left:${x}%;top:${y}%;width:${sz}px;height:${sz}px;animation-duration:${d}s;animation-delay:-${i % 7}s;opacity:${op}"></i>` }
  return s + '</div>'
}
const SNOWCSS = `.snow{position:absolute;inset:0;z-index:1;pointer-events:none}.snow i{position:absolute;border-radius:50%;background:#fff;animation:fall linear infinite}@keyframes fall{from{transform:translateY(-40px)}to{transform:translateY(80px)}}`
const garland = `<svg class="garland" viewBox="0 0 360 40" preserveAspectRatio="none"><path d="M0 8 Q45 34 90 8 T180 8 T270 8 T360 8" fill="none" stroke="var(--treeC)" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 5"/></svg>`

/* ---------------- 10 themes ---------------- */
const baseCopy = {
  season: 'HOLIDAYS', greet: 'Merry morning, Harsha', advent: 'Day 4 of the 12 Days of Christmas', adventSub: '4 days to 2027 · finish the year strong', orb: 'baubles lit today',
  focusTitle: 'Quiet like snowfall', focusAmb: 'Fireplace crackle', festMeal: 'Treat', healthTitle: 'Feast, but on plan', workTitle: 'Earn the plum cake', workCta: 'Start session',
  bizTitle: 'Year-end pipeline', bizList: 'Follow up before New Year', studyTitle: 'Winter study plan', studyNote: 'Holiday revision sprint', insTitle: 'Your festive week',
  vault: 'Gift Vault — your earned gems', vaultShort: 'Gift Vault', moreTitle: 'The workshop', profile: '12-day streak · 23 gifts unwrapped', moreXmas: 'Countdown', themeToggle: 'Christmas theme',
}
const T = [
  {
    id: 'silent-night', name: 'Silent Night', ref: 'shadcn-ui/ui', stars: '131.8k', blurb: 'Zinc-dark, quiet and precise — shadcn’s neutral cards and hairline borders, lit by one warm red and soft falling snow. The calmest of the ten.',
    swatch: ['#09090b', '#18181b', '#e11d48', '#16a34a', '#fafafa'], hero: 'tree', nav: 'bar', adventIcon: 'star',
    vars: `--page:#0c0c0e;--pageInk:#fafafa;--pageMute:#a1a1aa;--refBg:#18181b;--refBd:#27272a;--font:'Geist',Inter,sans-serif;--display:'Geist',Inter,sans-serif;--mono:'Geist Mono',monospace;--bezel:#27272a;--bg:#09090b;--ink:#fafafa;--mute:#a1a1aa;--card:#111113;--cardBd:1px solid #27272a;--r:14px;--rs:10px;--shadow:none;--accent:#e11d48;--onAccent:#fff;--accent2:#16a34a;--onAccent2:#fff;--accent3:#f59e0b;--ok:#22c55e;--track:#27272a;--soft:#1c1c20;--divider:1px solid #1f1f23;--nowBg:#1a1215;--navBg:#09090b;--navBd:1px solid #27272a;--treeC:#166534;--treeC2:#15803d;--starC:#fbbf24;--ornOff:#3f3f46;--ornOn:#f43f5e;--ornGlow:drop-shadow(0 0 4px #f43f5e);--navOn:#fafafa`,
    css: SNOWCSS, fonts: 'Geist:wght@400;500;600;700&family=Geist+Mono:wght@500;700',
  },
  {
    id: 'candy-cane', name: 'Candy Cane', ref: 'mui/material-ui', stars: '99.6k', blurb: 'Material You on a peppermint palette — tonal surfaces, big rounded cards, pill navigation and candy-cane progress bars.',
    swatch: ['#fff8f7', '#ffdad6', '#c0152f', '#1b6b3a', '#201a19'], hero: 'ring', nav: 'pill', adventIcon: 'gift',
    vars: `--page:#fbeeec;--pageInk:#201a19;--pageMute:#775653;--refBg:#fff;--refBd:#f1d5d1;--font:'Roboto Flex',Roboto,sans-serif;--display:'Roboto Flex',Roboto,sans-serif;--bezel:#201a19;--bg:#fff8f7;--ink:#201a19;--mute:#775653;--card:#fdeceb;--cardBd:0;--r:26px;--rs:16px;--shadow:none;--accent:#c0152f;--onAccent:#fff;--accent2:#1b6b3a;--onAccent2:#fff;--accent3:#b0611b;--ok:#1b6b3a;--track:#f3d3cf;--soft:#ffdad6;--divider:1px solid #f3d3cf;--nowBg:#ffdad6;--navBg:#fbe3e0;--pillOn:#ffb3ab;--navOn:#410007;--treeC:#1b6b3a;--h1:28px;--rpbar:99px`,
    css: `.hero{background:#ffdad6}.advent{background:repeating-linear-gradient(-45deg,#c0152f 0 14px,#fff 14px 28px);color:#fff}.advent .adv-m{background:#fff8f7;color:#201a19;border-radius:14px;padding:6px 10px}.advent .adv-r{background:#fff8f7;border-radius:12px;padding:2px 8px}.ring.big .rf,.ring .rf{stroke:#c0152f}`,
    fonts: 'Roboto+Flex:opsz,wght@8..144,400;8..144,600;8..144,800',
  },
  {
    id: 'aurora', name: 'Northern Lights', ref: 'DavidHDev/react-bits', stars: '55.3k', blurb: 'Motion-first, like React Bits — an aurora gradient drifting behind glass cards, gradient text and a glowing ring. Feels like Christmas Eve in Lapland.',
    swatch: ['#050816', '#0f1b3d', '#34d399', '#a78bfa', '#f0f9ff'], hero: 'ring', nav: 'float', adventIcon: 'star',
    vars: `--page:#04060f;--pageInk:#f0f9ff;--pageMute:#94a3b8;--refBg:rgba(255,255,255,.04);--refBd:rgba(255,255,255,.1);--font:'Space Grotesk',sans-serif;--display:'Space Grotesk',sans-serif;--bezel:#111827;--bg:#050816;--ink:#f0f9ff;--mute:#94a3b8;--card:rgba(255,255,255,.06);--cardBd:1px solid rgba(255,255,255,.1);--r:22px;--rs:14px;--shadow:0 8px 30px -12px rgba(0,0,0,.6);--accent:#34d399;--onAccent:#04130d;--accent2:#a78bfa;--onAccent2:#120a29;--accent3:#38bdf8;--ok:#34d399;--track:rgba(255,255,255,.1);--soft:rgba(255,255,255,.08);--divider:1px solid rgba(255,255,255,.07);--nowBg:rgba(52,211,153,.1);--navBg:rgba(15,23,42,.7);--treeC:#34d399;--heatC:#34d399`,
    css: `.scr::before{content:'';position:absolute;inset:-20% -30% auto;height:70%;background:radial-gradient(40% 50% at 30% 40%,rgba(52,211,153,.45),transparent 70%),radial-gradient(40% 45% at 70% 30%,rgba(167,139,250,.45),transparent 70%),radial-gradient(30% 40% at 50% 60%,rgba(56,189,248,.3),transparent 70%);filter:blur(30px);animation:aur 14s ease-in-out infinite alternate;z-index:0}@keyframes aur{to{transform:translateX(12%) scale(1.1)}}.card{backdrop-filter:blur(18px)}.hdr h1{background:linear-gradient(90deg,#a7f3d0,#c4b5fd,#7dd3fc);-webkit-background-clip:text;color:transparent}.ring .rf{stroke:url(#g)}.ring.big svg{filter:drop-shadow(0 0 12px rgba(52,211,153,.55))}.nav-float{backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,.1)}`,
    gradDef: true, fonts: 'Space+Grotesk:wght@400;500;600;700',
  },
  {
    id: 'gingerbread', name: 'Gingerbread House', ref: 'saadeghi/daisyui', stars: '43.3k', blurb: 'daisyUI’s playful, chunky components in warm gingerbread and icing — thick outlines, bouncy rounded shapes and a hand-drawn Christmas headline font.',
    swatch: ['#fdf3e7', '#c98b52', '#8b4513', '#d6334b', '#3f7d4e'], hero: 'tree', nav: 'pill', adventIcon: 'gift', hat: true,
    vars: `--page:#f6e6d2;--pageInk:#4a2511;--pageMute:#8a5a3a;--refBg:#fffaf3;--refBd:#e7c9a5;--font:'Nunito',sans-serif;--display:'Mountains of Christmas',cursive;--dls:0;--bezel:#4a2511;--bg:#fdf3e7;--ink:#4a2511;--mute:#8f6747;--card:#fffaf3;--cardBd:2.5px solid #4a2511;--r:22px;--rs:16px;--shadow:4px 4px 0 #c98b52;--accent:#d6334b;--onAccent:#fff;--accent2:#3f7d4e;--onAccent2:#fff;--accent3:#c98b52;--ok:#3f7d4e;--track:#f1dcc3;--soft:#f9e6cf;--divider:2px dashed #ecd2b2;--nowBg:#fde3e3;--navBg:#fffaf3;--navBd:2.5px solid #4a2511;--pillOn:#d6334b;--navOn:#fff;--treeC:#3f7d4e;--treeC2:#4f9a60;--starC:#f2b134;--ornOff:#f1dcc3;--ornOn:#d6334b;--ornStroke:#4a2511;--trunk:#8b4513;--h1:34px;--rav:16px`,
    css: `.hdr h1,.adv-r,.orbtxt b,.ri b,.kpis b,.big,.wkpi>b,.tile b,.pstage b,.exam b{font-weight:700}.advent{background:#c98b52;color:#fff}.advent .adv-m span{color:#fdecd6}.advent .adv-r{color:#fff}.scr::after{content:'';position:absolute;top:0;left:0;right:0;height:16px;background:radial-gradient(circle at 10px -2px,#fff 10px,transparent 11px) 0 0/20px 16px;z-index:4}`,
    fonts: 'Nunito:wght@400;600;800&family=Mountains+of+Christmas:wght@700',
  },
  {
    id: 'evergreen', name: 'Evergreen', ref: 'chakra-ui/chakra-ui', stars: '40.8k', blurb: 'Chakra’s calm, accessible defaults in deep pine and cream — soft shadows, generous spacing and a wreath that fills up as your day progresses.',
    swatch: ['#f7f5ef', '#1f3d2b', '#2f6b47', '#b8862b', '#a11d2b'], hero: 'wreath', nav: 'bar', adventIcon: 'tree',
    vars: `--page:#ecebe3;--pageInk:#13251a;--pageMute:#5b6b60;--refBg:#fff;--refBd:#dcdccf;--font:'Outfit',sans-serif;--display:'Fraunces',serif;--bezel:#13251a;--bg:#f7f5ef;--ink:#13251a;--mute:#66756b;--card:#fff;--cardBd:1px solid #e6e3d6;--r:18px;--rs:12px;--shadow:0 1px 2px rgba(19,37,26,.06),0 6px 18px -8px rgba(19,37,26,.14);--accent:#2f6b47;--onAccent:#fff;--accent2:#a11d2b;--onAccent2:#fff;--accent3:#b8862b;--ok:#2f6b47;--track:#e9e6da;--soft:#eef3ee;--divider:1px solid #f0ede3;--nowBg:#eef3ee;--navBg:#fff;--navBd:1px solid #e6e3d6;--treeC:#2f6b47;--h1:28px`,
    css: `.hero{background:linear-gradient(160deg,#1f3d2b,#2f6b47);color:#fff;border:0}.hero .mute,.hero span,.hero .orbmid span{color:#cfe3d5!important}.hero .kpis{border-top:1px solid rgba(255,255,255,.15)}.hero .rt,.hero .leaf{stroke:rgba(255,255,255,.18);fill:rgba(255,255,255,.14)}.hero .leaf.on{fill:#7fc59a}.hero .rf{stroke:#f0c46b}.hero .wreath .bow{fill:#e04b5a}.hero .pbar{background:rgba(255,255,255,.15)}.hero .pbar i{background:#f0c46b}.hero .bt i{background:rgba(255,255,255,.2)}.hero .bt i.hi{background:#f0c46b}.hero .bcol span{color:#cfe3d5}.advent{border-left:5px solid #a11d2b}`,
    fonts: 'Outfit:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,600',
  },
  {
    id: 'north-pole-hq', name: 'North Pole HQ', ref: 'tabler/tabler', stars: '42.3k', blurb: 'Tabler’s admin-dashboard DNA — dense stat cards, crisp tables, clear status badges. Santa’s operations centre: everything measurable at a glance.',
    swatch: ['#f6f8fb', '#ffffff', '#d63939', '#2fb344', '#182433'], hero: 'ring', nav: 'bar', adventIcon: 'snow',
    vars: `--page:#eef1f6;--pageInk:#182433;--pageMute:#667382;--refBg:#fff;--refBd:#dce1e7;--font:'Inter',sans-serif;--display:'Inter',sans-serif;--mono:'JetBrains Mono',monospace;--bezel:#182433;--bg:#f6f8fb;--ink:#182433;--mute:#667382;--card:#fff;--cardBd:1px solid #e6e8ec;--r:8px;--rs:6px;--shadow:0 1px 2px rgba(24,36,51,.04);--accent:#d63939;--onAccent:#fff;--accent2:#2fb344;--onAccent2:#fff;--accent3:#f59f00;--ok:#2fb344;--track:#eceff3;--soft:#fbebeb;--divider:1px solid #eef0f3;--nowBg:#fff5f5;--navBg:#fff;--navBd:1px solid #e6e8ec;--rpill:4px;--rpbar:2px;--rbar:2px;--rheat:2px;--h1:23px;--rav:6px;--rbtn:8px;--treeC:#2fb344`,
    css: `.hdr{border-bottom:1px solid #e6e8ec;padding-bottom:10px;margin:0 -16px 12px;padding-left:18px;padding-right:18px;background:#fff}.card{border-top:3px solid transparent}.card.hero{border-top-color:#d63939}.card.advent{border-top-color:#2fb344}.kick{color:#d63939}.timer{font-family:'JetBrains Mono'}`,
    fonts: 'Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700',
  },
  {
    id: 'santas-workshop', name: "Santa's Workshop", ref: 'ant-design/ant-design-pro', stars: '39.0k', blurb: 'Ant Design Pro’s structured, enterprise feel dressed in burgundy and gold — segmented controls, steps and clean data tables. Grown-up and organised.',
    swatch: ['#faf7f2', '#7a1c2c', '#a8823a', '#1e5b3a', '#1f1f1f'], hero: 'tree', nav: 'bar', adventIcon: 'gift',
    vars: `--page:#f1ece3;--pageInk:#1f1f1f;--pageMute:#6b6258;--refBg:#fff;--refBd:#e5dccd;--font:'Plus Jakarta Sans',sans-serif;--display:'Cormorant Garamond',serif;--bezel:#2a1015;--bg:#faf7f2;--ink:#1f1f1f;--mute:#7a7065;--card:#fff;--cardBd:1px solid #ece5d8;--r:10px;--rs:8px;--shadow:0 2px 8px rgba(122,28,44,.06);--accent:#7a1c2c;--onAccent:#fbeed1;--accent2:#a8823a;--onAccent2:#fff;--accent3:#1e5b3a;--ok:#1e5b3a;--track:#efe8dc;--soft:#f6ede4;--divider:1px solid #f2ece2;--nowBg:#fbf3ea;--navBg:#7a1c2c;--navOn:#f3d48a;--h1:32px;--rpill:4px;--treeC:#1e5b3a;--treeC2:#2a7049;--starC:#d9b25b;--ornOff:#e9dfcf;--ornOn:#a8823a;--trunk:#5b3a1e`,
    css: `.hdr h1{font-weight:700}.navi{color:#e7c2c8}.adv-l{background:#a8823a}.advent{background:linear-gradient(90deg,#fff,#fbf3e3);border-left:4px solid #a8823a}.ri b,.big,.tile b,.kpis b,.pstage b,.wkpi>b,.exam b,.orbtxt b,.adv-r{font-weight:700}.pstage{position:relative}.pstage:not(:last-child)::after{content:'›';position:absolute;right:-6px;top:30%;color:#a8823a;font-weight:800}.pstage.s3{background:#7a1c2c}`,
    fonts: 'Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Cormorant+Garamond:wght@600;700',
  },
  {
    id: 'golden-ornament', name: 'Golden Ornament', ref: 'magicuidesign/magicui', stars: '24.6k', blurb: 'Magic UI’s premium dark landing-page polish — shimmering gold borders, glowing number tickers and a spotlight on the tree. Luxe midnight Christmas.',
    swatch: ['#0b0a08', '#17140f', '#e9c46a', '#b91c1c', '#f5ecd7'], hero: 'tree', nav: 'dock', adventIcon: 'star',
    vars: `--page:#080705;--pageInk:#f5ecd7;--pageMute:#a39a86;--refBg:#14110c;--refBd:#3a3020;--font:'Manrope',sans-serif;--display:'Playfair Display',serif;--bezel:#1d1912;--bg:#0b0a08;--ink:#f5ecd7;--mute:#a39a86;--card:#14120d;--cardBd:1px solid #2f281b;--r:20px;--rs:14px;--shadow:0 10px 30px -15px rgba(0,0,0,.8);--accent:#e9c46a;--onAccent:#1a1407;--accent2:#b91c1c;--onAccent2:#fff;--accent3:#a3b18a;--ok:#c9a84c;--track:#2a2418;--soft:#1d1a13;--divider:1px solid #221d14;--nowBg:#1d1810;--navBg:rgba(30,26,18,.9);--treeC:#1f3b2a;--treeC2:#24452f;--starC:#f4d58d;--ornOff:#3a3222;--ornOn:#e9c46a;--ornGlow:drop-shadow(0 0 5px #e9c46a);--h1:30px;--heatC:#e9c46a`,
    css: `.card.hero{border:1px solid transparent;background:linear-gradient(#14120d,#14120d) padding-box,linear-gradient(120deg,#e9c46a,#3a3020 40%,#3a3020 60%,#e9c46a) border-box}.hero::before{content:'';position:absolute;left:50%;top:-40%;width:260px;height:260px;transform:translateX(-50%);background:radial-gradient(circle,rgba(233,196,106,.22),transparent 65%)}.hdr h1 em{font-style:italic;color:#e9c46a}.ri b,.orbtxt b,.big,.timer{background:linear-gradient(180deg,#fff3cf,#e9c46a);-webkit-background-clip:text;color:transparent}.ring.big svg{filter:drop-shadow(0 0 10px rgba(233,196,106,.45))}.nav-dock{border:1px solid #3a3020}`,
    fonts: 'Manrope:wght@400;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;1,600',
  },
  {
    id: 'pixel-xmas', name: '8-Bit Christmas', ref: 'nostalgic-css/NES.css', stars: '21.9k', blurb: 'NES.css retro pixel UI — chunky pixel borders, a pixel-art tree, game-style XP bars and achievements. Your day as a holiday video game.',
    swatch: ['#1a1c2c', '#f4f4f4', '#e43b44', '#3e8948', '#feae34'], hero: 'tree', nav: 'bar', adventIcon: 'gift',
    vars: `--page:#14152a;--pageInk:#f4f4f4;--pageMute:#a5a8c4;--refBg:#1e2040;--refBd:#3b3d6b;--font:'Press Start 2P',monospace;--display:'Press Start 2P',monospace;--dls:0;--bezel:#2b2d52;--bg:#1a1c2c;--ink:#f4f4f4;--mute:#9da3c8;--card:#262b44;--cardBd:4px solid #f4f4f4;--r:0;--rs:0;--shadow:4px 4px 0 #0b0c18;--accent:#e43b44;--onAccent:#fff;--accent2:#3e8948;--onAccent2:#fff;--accent3:#feae34;--ok:#63c74d;--track:#3a4466;--soft:#3a4466;--divider:2px dotted #3a4466;--nowBg:#3a2032;--navBg:#262b44;--navBd:4px solid #f4f4f4;--rpill:0;--rpbar:0;--rbar:0;--rheat:0;--rav:0;--rbtn:0;--rbtnw:0;--h1:15px;--treeC:#3e8948;--treeC2:#265c42;--starC:#feae34;--ornOff:#3a4466;--ornOn:#e43b44;--trunk:#733e39`,
    css: `body,.scr{image-rendering:pixelated}.rmain b,.rmain span,.sect,.kick,.navi span,.tm,.lbl,.macros label,.tag,.heat,.chip,.sl,.bcol span,.tile2,.kpis span,.ri span,.adv-m span,.orbtxt span,.nowpill{font-size:7.5px!important;line-height:1.6}.rmain b,.adv-m b,.ftitle,.mini b{font-size:9px!important}.ri b,.orbtxt b,.big,.wkpi>b,.tile b,.kpis b,.pstage b,.exam b,.adv-r{font-size:15px!important}.ring.big .ri b,.timer{font-size:24px!important}.pbar{height:12px;border:2px solid #f4f4f4;background:#1a1c2c}.pbar i{background:repeating-linear-gradient(90deg,var(--accent) 0 6px,#ff6b74 6px 8px)}.tgl,.tgl i{border-radius:0}.dotc{border-radius:0}.tree{shape-rendering:crispEdges}.tree .orn{rx:0}.cb,.iconbtn{border:3px solid #f4f4f4}.ring .rf{stroke-linecap:butt;stroke-dasharray:10 4!important}.top h2{font-size:30px;line-height:1.3}.top p{font-family:Inter,sans-serif;font-size:14px}.ref{font-family:Inter,sans-serif}.navi{padding:6px 2px;gap:6px}.nav{padding-left:2px;padding-right:2px}.pstage{padding:10px 2px}.pstage span{font-size:6.5px!important}.pstage b{font-size:13px!important}.hdr h1{line-height:1.5}`,
    fonts: 'Press+Start+2P',
  },
  {
    id: 'frosted-window', name: 'Frosted Window', ref: 'microsoft/fluentui', stars: '20.5k', blurb: 'Fluent 2’s acrylic and Mica materials — frosted-glass panels over a snowy window, light icy blues with a cranberry accent. Clean, bright and wintry.',
    swatch: ['#eef4fa', '#ffffff', '#0f6cbd', '#c4314b', '#242424'], hero: 'wreath', nav: 'float', adventIcon: 'snow',
    vars: `--page:#dfe9f3;--pageInk:#1b2733;--pageMute:#5a6b7d;--refBg:rgba(255,255,255,.7);--refBd:#c7d6e6;--font:'Noto Sans',sans-serif;--display:'Noto Sans',sans-serif;--bezel:#1b2733;--bg:#eaf2fa;--ink:#1b2733;--mute:#5b6d80;--card:rgba(255,255,255,.66);--cardBd:1px solid rgba(255,255,255,.9);--r:12px;--rs:8px;--shadow:0 2px 4px rgba(16,40,70,.06),0 8px 22px -10px rgba(16,40,70,.22);--accent:#0f6cbd;--onAccent:#fff;--accent2:#c4314b;--onAccent2:#fff;--accent3:#5bb2a9;--ok:#107c41;--track:#d5e1ee;--soft:#e3eefa;--divider:1px solid rgba(0,40,80,.06);--nowBg:#e3eefa;--navBg:rgba(255,255,255,.75);--treeC:#107c41;--h1:26px;--rpill:4px`,
    css: `.scr{background:linear-gradient(180deg,#cfe0f1 0%,#eaf2fa 38%,#f6f9fc 100%)}.scr::before{content:'';position:absolute;left:0;right:0;bottom:0;height:120px;background:radial-gradient(60% 100% at 20% 100%,#fff,transparent),radial-gradient(60% 100% at 80% 100%,#fff,transparent);z-index:0}.card,.nav-float{backdrop-filter:blur(24px) saturate(1.4)}.advent .adv-l{background:#c4314b}.hdr h1{font-weight:600}.kick{color:#0f6cbd}`,
    fonts: 'Noto+Sans:wght@400;500;600;700',
  },
]

/* ---------------- write pages ---------------- */
const grad = `<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34d399"/><stop offset=".5" stop-color="#a78bfa"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs></svg>`
T.forEach((t, i) => {
  t.copy = { ...baseCopy, ...(t.copy || {}) }
  if (t.id === 'golden-ornament') t.copy.greet = 'Good morning, <em>Harsha</em>'
  if (t.id === 'pixel-xmas') Object.assign(t.copy, { greet: 'PLAYER 1 READY', advent: 'LEVEL 4 / 12 DAYS', adventSub: '4 DAYS TO 2027', focusTitle: 'BOSS FIGHT', healthTitle: 'HP & FUEL', workTitle: 'STRENGTH QUEST', bizTitle: 'TRADE ROUTES', studyTitle: 'SKILL TREE', insTitle: 'HIGH SCORES', moreTitle: 'INVENTORY', vault: 'LOOT CHEST', orb: 'LIGHTS ON' })
  if (t.id === 'north-pole-hq') Object.assign(t.copy, { greet: 'Operations · Mon 28 Dec', focusTitle: 'Focus session', healthTitle: 'Nutrition & recovery', workTitle: 'Training log', bizTitle: 'Sales pipeline', studyTitle: 'NIOS progress', insTitle: 'Weekly report', moreTitle: 'All modules' })
  const scr = screens(t)
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Kairo · ${t.name}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=${t.fonts}&display=swap" rel="stylesheet">
<style>:root{${t.vars}}${BASE}${t.css || ''}</style></head><body>${t.gradDef ? grad : ''}
<div class="top"><div><div class="no">Kairo Christmas concept ${String(i + 1).padStart(2, '0')} / 10</div><h2>${t.name}</h2><p>${t.blurb}</p></div>
<div class="ref"><span class="st">Reference</span><b>github.com/${t.ref}</b><span class="st">★ ${t.stars} stars</span><div class="sw">${t.swatch.map(c => `<i style="background:${c}"></i>`).join('')}</div></div></div>
<div class="grid">${scr.map(([l, h]) => `<div><div class="lab">${l}</div>${h}</div>`).join('')}</div></body></html>`
  fs.writeFileSync(path.join(OUT, `${String(i + 1).padStart(2, '0')}-${t.id}.html`), html)
})
fs.writeFileSync(path.join(OUT, 'themes.json'), JSON.stringify(T.map((t, i) => ({ n: i + 1, id: t.id, name: t.name, ref: t.ref, stars: t.stars }))))
console.log('ok', T.length)
