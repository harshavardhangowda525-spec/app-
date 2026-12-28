// @ts-nocheck
/* Interactive snow. Cards carry a bank of snow on their top edge, and snow is conserved while you handle it:
   pushing, scooping, rolling and dumping all move real volume. World coordinates are page pixels.
   Banks are found by scanning the page (see scan), so screens need no wiring; nothing is added to React's DOM. */
export function createSnow(bg, fg, world) {
  const STEP = 4, G = 1900, M = 220; let still = false, dead = false, paused = false, raf = 0, cy = 0, S = 1, ST = 1, lights = [], pageKey = '';
  const B = bg.getContext('2d'), F = fg.getContext('2d');
  const saved = new Map(); let W = 0, H = 0, D = 1, banks = [], flakes = [], clumps = [], ents = [], amount = 1, gust = 0, t = 0, onSpeak = () => '', stage = 0;
  const ptr = { x: -999, y: -999, vx: 0, vy: 0 };
  const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* paper-like snow texture, shared by canvas and CSS */
  const tex = document.createElement('canvas'); tex.width = tex.height = 160;
  { const x = tex.getContext('2d'); x.fillStyle = '#eeedea'; x.fillRect(0, 0, 160, 160);
    for (let i = 0; i < 1500; i++) { x.fillStyle = Math.random() < .5 ? `rgba(150,158,175,${rand(.05, .2)})` : `rgba(255,255,255,${rand(.3, .9)})`; const s = rand(.5, 1.9); x.fillRect(Math.random() * 160, Math.random() * 160, s, s) } }
  document.documentElement.style.setProperty('--paper', `url(${tex.toDataURL()})`);
  const paper = F.createPattern(tex, 'repeat');

  /* ---------- banks ---------- */
  class Bank {
    constructor(el, cap, key) {
      this.el = el; this.key = key; this.cap = cap;
      this.R = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, 26);
      this.ph = Math.random() * 9; this.read(); const old = saved.get(key); if (old && old.length === this.h.length) this.h = old; else this.fill(1); saved.set(key, this.h);
      const s = document.createElement('div'); s.className = 'grab'; s.style.height = this.cap + 13 + 'px'; this.s = s;
      s.addEventListener('pointerdown', e => press(e, this)); world.prepend(s);
    }
    read() {
      const r = this.el.getBoundingClientRect(); this.x = r.left + scrollX; this.y = r.top + scrollY;
      if (r.height && this.R > r.height / 2) this.R = r.height / 2;
      const n = Math.max(2, Math.round(r.width / STEP) + 1);
      if (!this.h || this.h.length !== n) { const o = this.h; this.h = new Float32Array(n); if (o) for (let i = 0; i < n; i++) this.h[i] = o[Math.round(i * (o.length - 1) / (n - 1))] }
      this.w = r.width; const k = this.x + ',' + this.y + ',' + this.w; if (this.s && k !== this.k) { this.k = k; this.s.style.width = this.w + 'px'; this.s.style.transform = `translate(${this.x}px,${this.y - this.cap - 8}px)` }
    }
    fill(k) { const n = this.h.length; for (let i = 0; i < n; i++) { const u = i / n * 6 + this.ph; this.h[i] = this.cap * k * clamp(.62 + .26 * Math.sin(u) + .16 * Math.sin(u * 2.7 + 1) + rand(-.04, .04), .15, 1.1) } }
    corner(d) { const R = this.R, e = Math.min(d, this.w - d); return e >= R ? 0 : R - Math.sqrt(Math.max(0, R * R - (R - Math.max(e, 0)) ** 2)) }
    edge(d) { return Math.sqrt(clamp(Math.min(d, this.w - d) / 11, 0, 1)) }
    at(x) { const i = clamp(Math.round((x - this.x) / STEP), 0, this.h.length - 1); return this.h[i] }
    top(x) { const d = clamp(x - this.x, 0, this.w); return this.y + this.corner(d) - this.at(x) * this.edge(d) }
    over(x, m = 4) { return x > this.x + m && x < this.x + this.w - m }
    add(x, vol, s = 9) { const c = (x - this.x) / STEP, k = Math.ceil(s * 2.2 / STEP); let sum = 0; for (let j = -k; j <= k; j++) sum += Math.exp(-((j * STEP / s) ** 2)); for (let j = -k; j <= k; j++) { const i = Math.round(c) + j; if (i >= 0 && i < this.h.length) this.h[i] = Math.min(90, this.h[i] + vol / STEP * Math.exp(-((j * STEP / s) ** 2)) / sum) } }
    take(x, half, frac, max = 1e9) { let v = 0; const c = (x - this.x) / STEP; for (let i = Math.max(0, Math.ceil(c - half / STEP)); i <= Math.min(this.h.length - 1, c + half / STEP) && v < max; i++) { const q = Math.min(this.h[i] * frac, (max - v) / STEP); this.h[i] -= q; v += q * STEP } return v }
    relax() { const h = this.h, m = 3.1; for (let p = 0; p < 2; p++) for (let i = 0; i < h.length - 1; i++) { const d = h[i] - h[i + 1]; if (d > m) { const q = (d - m) * .3; h[i] -= q; h[i + 1] += q } else if (d < -m) { const q = (-d - m) * .3; h[i] += q; h[i + 1] -= q } } }
    draw() {
      const n = this.h.length, X = i => this.x + Math.min(i * STEP, this.w), c = F;
      if (this.y - 100 > cy + H + 2 * M || this.y + 40 < cy) return;
      const bot = i => { const d = Math.min(i * STEP, this.w), q = Math.min(1, this.h[i] / 7); return this.y + this.corner(d) + q * (1.6 + 1.9 * Math.sin(d * .045 + this.ph) + 1.1 * Math.sin(d * .13 + this.ph * 2)) * this.edge(d) };
      c.beginPath(); c.moveTo(X(0), this.y + this.corner(0));
      for (let i = 0; i < n; i++) { const d = Math.min(i * STEP, this.w); c.lineTo(X(i), this.y + this.corner(d) - this.h[i] * this.edge(d)) }
      for (let i = n - 1; i >= 0; i--) c.lineTo(X(i), bot(i));
      c.closePath(); c.fillStyle = paper; c.fill();
      c.save(); c.clip(); c.beginPath(); for (let i = 0; i < n; i++) c.lineTo(X(i), bot(i)); c.strokeStyle = 'rgba(112,130,165,.34)'; c.lineWidth = 7; c.stroke(); c.restore();
    }
  }
  /* room above an element: its snow may only be as deep as the gap it falls into */
  const gapAbove = (el, top) => { for (let e = el, i = 0; e && i < 6; e = e.parentElement, i++) { let p = e.previousElementSibling; while (p && !p.getBoundingClientRect().height) p = p.previousElementSibling; if (p && getComputedStyle(p).position !== 'absolute') { const b = p.getBoundingClientRect().bottom; if (b <= top + 1) return top - b } } return 40 };
  let home = false;
  const scan = () => {
    if (dead) return; paused = !!document.querySelector('[data-cover]');
    const picked = [], next = []; let auto = 0;
    const all = document.querySelectorAll('[data-snow], [data-snowzone] .glass');
    for (const el of all) {
      if (el.closest('[data-nosnow]') || picked.some(p => p.contains(el))) continue;
      const r = el.getBoundingClientRect(), set = +el.dataset.snow; if (!r.width) continue;
      if (!set && (r.width < 230 || r.height < 58 || auto >= 14)) continue;
      const cap = set || Math.min(15, gapAbove(el, r.top) - 1); if (cap < 10 && !set) continue;
      if (!set) auto++; picked.push(el);
      const key = pageKey + '#' + (el.dataset.bank || picked.length), old = banks.find(b => b.el === el);
      if (old) { old.read(); next.push(old) } else next.push(new Bank(el, cap, key));
    }
    for (const b of banks) if (!next.includes(b)) b.s.remove();
    banks = next; const hero = document.querySelector('[data-hero]'), top = banks.find(b => b.el === hero);
    ST = hero?.dataset.hero === 'ledge' ? .64 : 1; world.style.visibility = top ? '' : 'hidden'; if (!top) return;
    if (!ents.length) { put(top, 'man', ST < 1 ? .5 : .2); put(top, 'shovel', ST < 1 ? .74 : .82) }
    // On a new page everyone walks back to the hero card. They are set on it, not dropped, because the card may still be sliding in.
    let lost = 0; for (const e of ents) if (!e.held && e.on !== top && (home || e.lost || (e.on && !banks.includes(e.on)))) settle(e, top, lost++);
    home = false;
  };
  const settle = (e, b, n = 0) => { const sm = ST < 1; e.lost = false; e.on = b; e.fx = e.kind === 'shovel' ? (sm ? .74 : .82) : sm ? clamp(.5 - .15 * n, .08, .9) : clamp(.2 + .17 * n, .1, .7); e.x = b.x + b.w * e.fx; e.y = b.top(e.x) - 40; e.vx = e.vy = 0 };
  const put = (b, k, fx) => new Ent(k, b.x + b.w * fx, b.top(b.x + b.w * fx), { on: b, fx });
  const below = (x, y) => { let b = null, m = 1e9; for (const k of banks) if (k.over(x)) { const s = k.top(x); if (s >= y - 6 && s < m) { m = s; b = k } } return b };

  /* ---------- loose snow ---------- */
  const puff = (x, y, vol, vx = 0, vy = 0, sp = 90) => { let n = clamp(Math.round(vol / 26), 1, 34); const v = vol / n; while (n-- > 0 && clumps.length < 420) clumps.push({ x: x + rand(-6, 6), y: y + rand(-6, 3), vx: vx + rand(-sp, sp), vy: vy - rand(0, sp), v, r: clamp(Math.sqrt(v / 3.14) * rand(.8, 1.2), 1, 5), k: Math.random() * 6 }) };

  /* ---------- characters: snowmen, balls, shovel ---------- */
  const MAN = `<svg viewBox="0 0 90 118" width="90" height="118" aria-hidden="true"><defs><pattern id="pp" width="70" height="70" patternUnits="userSpaceOnUse"><image width="70" height="70"/></pattern></defs>
  <g class="lean"><g class="armL"><path d="M25 72 8 58M13 62l-8 0M12 61l-1-8" stroke="#6b4a35" stroke-width="2.6" stroke-linecap="round" fill="none"/></g><g class="armR"><path d="M65 72 82 58M77 62l8 0M78 61l1-8" stroke="#6b4a35" stroke-width="2.6" stroke-linecap="round" fill="none"/></g>
  <path class="b" d="M45 60c17 0 29 11 29 28 0 16-9 28-29 28S16 104 16 88c0-17 12-28 29-28z"/><path class="sd" d="M71 78c5 20-6 37-26 38-11 0-18-3-23-9 22 5 42-3 49-29z"/>
  <circle cx="45" cy="83" r="2.2" fill="#23262d"/><circle cx="45" cy="93" r="2.2" fill="#23262d"/><circle cx="45" cy="103" r="2.2" fill="#23262d"/>
  <g class="head"><path class="b" d="M45 23c13 0 22 9 22 21 0 13-9 21-22 21s-22-8-22-21c0-12 9-21 22-21z"/><path class="sd" d="M65 36c5 15-5 28-20 29-8 0-13-2-17-6 17 3 33-5 37-23z"/>
  <g class="face"><circle cx="38" cy="41" r="2.5" fill="#23262d"/><circle cx="53" cy="41" r="2.5" fill="#23262d"/><path d="M45 46l18 4.500-17 3.500c-3 .4-4-7.500-1-8z" fill="#f2743b"/><path d="M46 53l9-1.800 8-1.700-17 4z" fill="#cf5524"/><path d="M37 55q5 4.500 11 3" stroke="#23262d" stroke-width="1.800" fill="none" stroke-linecap="round"/></g>
  <g class="hat"><path d="M22 31C25 12 40 3 55 8c10 3 17 11 20 21-6-6-9-7-12-7l3 9z" fill="#d8322f"/><path d="M50 7c12 1 20 9 25 22-6-6-9-7-12-7l3 9h-8c0-9-3-17-8-24z" fill="#a92224"/><rect x="18" y="26" width="53" height="10" rx="5" class="b"/><circle cx="76" cy="31" r="6" class="b"/></g></g>
  <g class="scarf"><path d="M26 60c10 7 28 7 38 0l2 7c-12 8-30 8-42 0z" fill="#2f9e4f"/><path d="M55 67l9 21-9 3-7-22z" fill="#237c3d"/><path d="M33 64l-1 6M43 66v6M53 65l1 6" stroke="#f4f1ea" stroke-width="2.400"/></g></g></svg>`;
  const SHOVEL = `<svg viewBox="0 0 44 150" width="44" height="150" aria-hidden="true"><path d="M22 14V104" stroke="#b98450" stroke-width="5.500" stroke-linecap="round"/><path d="M23.800 16V100" stroke="#8b5e36" stroke-width="1.800"/><path d="M12 5h20c3 0 3 3 2 5l-6 8H16l-6-8c-1-2-1-5 2-5z" fill="none" stroke="#d8322f" stroke-width="4.500" stroke-linejoin="round"/><path d="M17 94h10v12H17z" fill="#8f959f"/><path d="M6 104h32c2 0 3 1 3 3v24c0 8-10 15-19 17-9-2-19-9-19-17v-24c0-2 1-3 3-3z" fill="#d8322f"/><path d="M34 104h4c2 0 3 1 3 3v24c0 8-10 15-19 17 9-9 14-24 12-44z" fill="#a92224"/><path d="M11 110v18" stroke="#ff8a80" stroke-width="2.500" stroke-linecap="round"/><path class="load" d="M2 134C0 116 9 104 22 103s23 13 20 31c-6 8-13 12-20 14-8-2-16-7-20-14z"/></svg>`;

  class Ent {
    constructor(kind, x, y, o = {}) {
      Object.assign(this, { kind, x, y, vx: 0, vy: 0, on: null, fx: 0, rot: 0, sq: 0, sqv: 0, wob: 0, wobv: 0, load: 0, held: false, r: 12, k: 1 }, o);
      const el = this.el = document.createElement(kind === 'ball' ? 'div' : 'button'); el.className = 'ent ' + kind; el._e = this;
      if (kind === 'man') { el.type = 'button'; el.innerHTML = MAN.replaceAll('pp"', 'pp' + (++Ent.n) + '"') + '<span class="say" role="status"></span>'; el.querySelector('image').setAttribute('href', tex.toDataURL()); el.style.setProperty('--b', `url(#pp${Ent.n})`); el.setAttribute('aria-label', 'Snowman. Press to talk, drag to move, arrow keys to walk.'); this.w = 78; this.hh = 118; el.classList.add('s' + stage) }
      if (kind === 'shovel') { el.type = 'button'; el.innerHTML = SHOVEL; el.setAttribute('aria-label', 'Snow shovel. Drag it through snow to scoop, let go to throw. Press to clear the bank it stands on.'); this.w = 44; this.hh = 150 }
      world.append(el); ents.push(this);
      el.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); el.focus({ preventScroll: true, focusVisible: false }); hold(e, this) });
      el.addEventListener('keydown', e => this.key(e)); this.place();
    }
    key(e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.tap() }
      if (/Arrow(Left|Right)/.test(e.key) && this.on) { e.preventDefault(); e.stopPropagation(); this.fx = clamp(this.fx + (e.key === 'ArrowLeft' ? -12 : 12) / this.on.w, .04, .96); this.wobv = e.key === 'ArrowLeft' ? -3 : 3; if (this.kind === 'shovel') { const v = this.on.take(this.x, 20, .8); puff(this.x, this.y - 20, v, e.key === 'ArrowLeft' ? -260 : 260, -260) } }
    }
    tap() {
      if (this.kind === 'man') { this.hop(); this.el.classList.remove('wave'); void this.el.offsetWidth; this.el.classList.add('wave'); this.speak(onSpeak()) }
      if (this.kind === 'shovel' && this.on) sweep(this.on);
    }
    speak(s) { const b = this.el.querySelector('.say'); if (!b) return; b.textContent = s; b.style.setProperty('--us', 1 / (S * this.k)); const sx = this.x - scrollX; b.style.setProperty('--sx', clamp(0, 116 - sx + 8, 0) + clamp(W - sx - 124, -120, 0) + Math.max(0, 124 - sx) + 'px'); b.classList.add('on'); clearTimeout(this.st); this.st = setTimeout(() => b.classList.remove('on'), 4200) }
    hop() { if (this.on) puff(this.x, this.y - 4, 160, 0, -90); this.vy = -430; this.vx = 0; this.on = null }
    foot() { return this.kind === 'ball' ? this.r * .82 : 0 }
    place() {
      const e = this.el.style;
      if (this.kind === 'ball') { const d = this.r * 2; e.width = e.height = d + 'px'; e.transform = `translate(${this.x - this.r}px,${this.y - d + this.r * .18}px) rotate(${this.rot}rad) scale(${1 + this.sq * .5},${1 - this.sq})` }
      else if (this.kind === 'man') e.transform = `translate(${this.x - 45}px,${this.y - 114}px) rotate(${this.wob}rad) scale(${S * this.k * (1 + this.sq * .6)},${S * this.k * (1 - this.sq)})`;
      else { e.transform = `translate(${this.x - 22}px,${this.y - 144}px) rotate(${this.rot}rad) scale(${S})`; e.setProperty('--load', clamp(Math.sqrt(this.load / 1500), 0, 1)) }
    }
    step(dt) {
      this.sqv += (-this.sq * 260 - this.sqv * 13) * dt; this.sq = clamp(this.sq + this.sqv * dt, -.2, .32);
      this.wobv += (-this.wob * 150 - this.wobv * 7) * dt; this.wob = clamp(this.wob + this.wobv * dt, -.6, .6);
      if (this.held) return this.drag(dt);
      if (this.kind === 'shovel') this.rot += (.16 - this.rot) * Math.min(1, dt * 9);
      if (this.on) {
        if (!banks.includes(this.on)) { this.on = null; this.lost = true; return }
        this.x = this.on.x + this.fx * this.on.w; const s = this.on.y + this.on.corner(this.fx * this.on.w), h = this.on.at(this.x);
        const y = s - h * (this.kind === 'shovel' ? .1 : .55) + (this.kind === 'shovel' ? 5 : 3); this.y += (y - this.y) * Math.min(1, dt * 14); return
      }
      if (this.lost) return;
      const py = this.y; this.vy = Math.min(this.vy + G * dt, 1500); this.x += this.vx * dt; this.y += this.vy * dt; this.rot += this.kind === 'ball' ? this.vx * dt / this.r : 0; this.vx *= .996;
      const L = 16, Rr = document.documentElement.clientWidth - 16; if (this.x < L || this.x > Rr) { this.x = clamp(this.x, L, Rr); this.vx *= -.35 }
      if (this.kind === 'ball') for (const o of ents) if (o !== this && !o.held) {
        const dx = this.x - o.x;
        if (o.kind === 'man' && Math.abs(dx) < 30 * S && this.y > o.y - 104 * S && this.y < o.y - 6 && Math.hypot(this.vx, this.vy) > 240) { o.wobv += Math.sign(this.vx || 1) * 9; o.speak('Hey! Good aim.'); return this.splat() }
        if (o.kind === 'ball' && o.on && this.vy > 0 && Math.abs(dx) < o.r * .95 && this.y > o.y - o.r * 2 && py < o.y - o.r * .5) return build(o, this);
      }
      if (this.vy <= 0) return;
      for (const b of banks) if (b.over(this.x, 8)) { const s = b.top(this.x); if (py <= s + 7 && this.y >= s) return this.land(b, s) }
      const max = document.documentElement.scrollHeight; if (this.y > max + 40) { const b = banks.find(k => k.el.dataset.hero) || banks[0]; if (b) return settle(this, b); this.y = scrollY - 10; this.vy = 0; this.x = clamp(this.x, 60, Rr - 60) }
    }
    land(b, s) {
      const v = this.vy; if (this.kind === 'ball' && (v > 1020 || Math.abs(this.vx) > 640)) { this.y = s; return this.splat() }
      this.on = b; this.fx = clamp((this.x - b.x) / b.w, .02, .98); this.y = s; this.vx = this.vy = 0; this.sqv = v * .0052; puff(this.x, s - 2, b.take(this.x, 22, clamp(v / 2600, .05, .45)), 0, -v * .13, 60 + v * .09);
      if (this.kind === 'shovel' && this.load) this.dump(0, 0);
    }
    splat() { puff(this.x, this.y - this.r, Math.PI * this.r * this.r, this.vx * .2, -90, 170); this.gone() }
    gone() { this.el.remove(); ents = ents.filter(e => e !== this) }
    drag(dt) {
      const px = this.x, py = this.y, k = Math.min(1, dt * 26); this.x += (ptr.x + this.ox - this.x) * k; this.y += (ptr.y + this.oy - this.y) * k;
      const ux = (this.x - px) / dt, uy = (this.y - py) / dt; this.vx += (ux - this.vx) * .3; this.vy += (uy - this.vy) * .3;
      if (this.kind === 'man') this.wobv += clamp(-this.vx * .02, -14, 14) * dt * 14;
      if (this.kind === 'ball') { this.rot += (this.x - px) / this.r; for (const b of banks) if (b.over(this.x) && Math.abs(this.y - b.top(this.x)) < 16 && Math.abs(this.x - px) > .4 && this.r < 38) { const v = b.take(this.x, this.r * .6, .4); this.r = Math.min(38, Math.sqrt(this.r ** 2 + v / 3.14)) } }
      if (this.kind === 'shovel') {
        this.rot += (clamp(this.vx * .0011, -.75, .75) - this.rot) * Math.min(1, dt * 10);
        for (const b of banks) if (b.over(this.x, 2) && this.y > b.top(this.x) - 1 && this.y < b.y + 46) { const v = b.take(this.x, 20, .55, 1700 - this.load); this.load += v; if (v > 30 && Math.random() < .5) puff(this.x, b.y - 8, Math.min(26, b.take(this.x + 24 * Math.sign(this.vx), 8, .2)), this.vx * .3, -60) }
      }
    }
    dump(vx, vy) { const v = this.load; this.load = 0; if (v > 8) puff(this.x, this.y - 26, v, vx, vy, 70) }
  }
  Ent.n = 0;
  const hold = (e, en) => {
    track(e); en.held = true; en.on = null; en.ox = en.x - ptr.x; en.oy = en.y - ptr.y; en.el.classList.add('held'); const sx = ptr.x, sy = ptr.y, st = performance.now(); let far = 0;
    const mv = v => { if (v.pointerId !== e.pointerId) return; track(v); far = Math.max(far, Math.hypot(ptr.x - sx, ptr.y - sy)) };
    const up = v => { if (v.pointerId !== e.pointerId) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); en.held = false; en.el.classList.remove('held');
      const dip = banks.find(b => b.over(en.x) && en.y > b.top(en.x) && en.y < b.y + 60); if (dip) en.y = dip.top(en.x) - 2; // let go just inside a card: stand on it, don't fall through
      const tap = far < 7 && performance.now() - st < 500; en.vx = tap ? 0 : clamp(en.vx, -1100, 1100); en.vy = tap ? 0 : clamp(en.vy, -1200, 900);
      if (en.kind === 'shovel' && en.load) { en.dump(en.vx * .8, Math.min(en.vy * .8, -40)); en.vx *= .1; en.vy = 0 }
      if (tap) { const b = below(en.x, en.y - 24); if (b) { en.on = b; en.fx = clamp((en.x - b.x) / b.w, .02, .98) } en.tap() } used(en.kind) };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
  const build = (a, b) => {
    const s = a.on, fx = a.fx, k = clamp((a.r + b.r) / 46, .55, 1.05), x = a.x, y = a.y; a.gone(); b.gone(); const old = ents.filter(e => e.kind === 'man'); if (old.length > 4) old[1].gone();
    const m = new Ent('man', x, y, { k, on: s, fx }); m.el.classList.add('born'); m.sqv = -5; puff(x, y - 60, 260, 0, -120, 190); m.speak('Hello! You just built me.'); used('build');
  };

  let glide = 0;
  /* hand on snow: sideways pushes it, upwards pulls out a snowball */
  const press = (e, b) => {
    if (e.button) return; e.preventDefault(); track(e); const t0 = performance.now(), cy0 = e.clientY; let ly = e.clientY, vs = 0, sp = 0, moves = 0, lt = t0; cancelAnimationFrame(glide); let lx = ptr.x, sx = ptr.x, sy = ptr.y, mode = '';
    const mv = v => { if (v.pointerId !== e.pointerId) return; track(v); const dx = ptr.x - lx, up = sy - ptr.y, my = v.clientY - ly, nw = performance.now(); if (mode !== 'scroll') { sp = .3 * sp + .7 * Math.abs(my) / Math.max(4, nw - lt); moves++ }
      if (!mode && e.pointerType === 'touch' && Math.abs(v.clientY - cy0) > 13 && Math.abs(v.clientY - cy0) > Math.abs(ptr.x - sx) && (v.clientY > cy0 || sp > .5)) mode = 'scroll';
      if (mode === 'scroll') { scrollBy(0, -my); vs = .6 * vs + .4 * my / Math.max(1, nw - lt); ly = v.clientY; lt = nw; return }
      ly = v.clientY; lt = nw;
      if (moves > 1 && up > (mode ? 34 : 13) && up > Math.abs(ptr.x - sx) * 1.1) {
        let vol = b.take(sx, 30, .85); if (vol < 160) vol += b.take(sx, 90, .8); if (vol < 160) vol += b.take(sx, 170, .6); if (vol > 90) { end(); const n = new Ent('ball', ptr.x, ptr.y + 8, { r: clamp(Math.sqrt(vol / 3.14) * 1.15, 9, 22) }); hold(v, n); puff(sx, b.y - 4, 40); return } b.add(sx, vol) }
      if (!mode && Math.abs(ptr.x - sx) > 6 && Math.abs(ptr.x - sx) > up) mode = 'push';
      if (mode && dx) { const dir = Math.sign(dx), n = Math.ceil(Math.abs(dx) / 5); for (let i = 1; i <= n; i++) { const x = lx + dx * i / n, v2 = b.take(x, 11, .72); if (v2 < .5) continue; const to = x + dir * 21; if (b.over(to, 0)) { b.add(to, v2 * .93, 9); if (Math.random() < .25) puff(to, b.top(to), v2 * .07 + 4, dir * 130, -110, 50) } else puff(b.x + (dir > 0 ? b.w + 6 : -6), b.y, v2, dir * 110, -30, 40) } }
      lx = ptr.x };
    const end = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (mode === 'push') used('push'); if (mode === 'scroll' && performance.now() - lt < 80) { let q = vs * 16; const g = () => { scrollBy(0, -q); q *= .955; if (Math.abs(q) > .4) glide = requestAnimationFrame(g) }; g() } }, up = v => { if (v.pointerId === e.pointerId) end() };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
  const sweep = b => { for (let i = 0; i < b.h.length; i += 4) { const x = b.x + i * STEP; puff(x, b.y - 8, b.take(x, 8, .95), rand(120, 340), -rand(160, 420), 60) } };
  const track = e => { const x = e.clientX + scrollX, y = e.clientY + scrollY; ptr.vx = x - ptr.x; ptr.vy = y - ptr.y; ptr.x = x; ptr.y = y };
  const onMove = e => { track(e); if (ptr.y < 74) for (const l of lights) if (Math.abs(l.x - ptr.x) < 26) l.v += clamp(ptr.vx, -9, 9) * .9 };
  addEventListener('pointermove', onMove, { passive: true });
  let used = () => {};

  /* ---------- frame ---------- */
  const flake = top => { const z = Math.random() ** 1.6; return { x: Math.random() * W, y: top ? -8 : Math.random() * H, z, r: .8 + z * 2.1, v: 22 + z * 62, a: Math.random() * 6, s: rand(-1.4, 1.4), p: Math.random() * 6, c: Math.random() < .35 + z * .4 } };
  const size = () => { D = Math.min(devicePixelRatio || 1, 2); W = document.documentElement.clientWidth; H = innerHeight; bg.width = W * D; bg.height = H * D; bg.style.width = W + 'px'; bg.style.height = H + 'px'; fg.width = W * D; fg.height = (H + 2 * M) * D; fg.style.width = W + 'px'; fg.style.height = H + 2 * M + 'px'; cy = -1e6; count() };
  const count = () => { const n = still ? 0 : Math.round(clamp(W * H / 9500, 45, 170) * amount); while (flakes.length < n) flakes.push(flake(false)); flakes.length = n };
  const step = dt => {
    t += dt; gust *= Math.exp(-dt * .9); const wind = Math.sin(t * .23) * 16 + Math.sin(t * .07) * 12 + gust;
    for (let i = 0; i < flakes.length; i++) { const f = flakes[i], X = f.x + scrollX, Y = f.y + scrollY, d2 = (X - ptr.x) ** 2 + (Y - ptr.y) ** 2, py = f.y; if (d2 < 5200) f.x += ptr.vx * .12 * f.z;
      f.y += f.v * dt; f.x += (wind * (.4 + f.z) + Math.sin(t * 1.1 + f.p) * 9) * dt; f.a += f.s * dt;
      if (f.c) for (const b of banks) if (b.over(X, 3)) { const s = b.top(X) - scrollY; if (py <= s && f.y >= s) { if (b.at(X) < b.cap * 1.15) b.add(X, 5 + f.r * 5, 7); flakes[i] = flake(true); break } }
      if (f.y > H + 8 || f.x < -20 || f.x > W + 20) { const q = flakes[i] = flake(true); if (Math.abs(wind) > 60) { q.x = wind > 0 ? -10 : W + 10; q.y = Math.random() * H } } }
    ptr.vx *= .85; ptr.vy *= .85;
    if (Math.abs(gust) > 40) for (const b of banks) if (Math.random() < .5) { const x = b.x + Math.random() * b.w; puff(x, b.top(x), b.take(x, 9, .3), gust * .9, -70, 40) }
    const bottom = document.documentElement.scrollHeight + 30;
    clumps = clumps.filter(c => { const py = c.y; c.vy += G * .62 * dt; c.vx *= .992; c.x += c.vx * dt; c.y += c.vy * dt; if (c.vy > 0) for (const b of banks) if (b.over(c.x, 1)) { const s = b.top(c.x); if (py <= s + 3 && c.y >= s) { b.add(c.x, c.v, 6); return false } } return c.y < bottom });
    for (const b of banks) { b.read(); b.relax() } S += (ST - S) * Math.min(1, dt * 7);
    if (!still) lights.forEach((l, k) => { l.v += (-l.a * 90 - l.v * 1.8 + Math.sin(t * 1.1 + k) * 1.2) * dt; l.a += l.v * dt; l.el.setAttribute('transform', `rotate(${(l.a * 14).toFixed(2)})`) });
    for (const e of [...ents]) e.step(dt);
  };
  const draw = () => {
    B.setTransform(D, 0, 0, D, 0, 0); B.clearRect(0, 0, W, H); B.fillStyle = '#e9e8e5';
    for (const f of flakes) { const r = f.r, c = Math.cos(f.a) * r, s = Math.sin(f.a) * r; B.globalAlpha = .35 + f.z * .6; B.beginPath(); B.moveTo(f.x + c, f.y + s); B.lineTo(f.x - s * .9, f.y + c * .8); B.lineTo(f.x - c * .8, f.y - s); B.lineTo(f.x + s * .7, f.y - c); B.fill() }
    B.globalAlpha = 1;
    // The canvas sits in the page and scrolls with it, so snow never lags behind its card; it is only re-placed near its edges.
    if (Math.abs(scrollY - M - cy) > M * .55) { cy = Math.round(scrollY - M); fg.style.transform = `translate(0,${cy}px)` }
    F.setTransform(D, 0, 0, D, 0, 0); F.clearRect(0, 0, W, H + 2 * M); F.translate(-scrollX, -cy);
    for (const b of banks) b.draw();
    F.fillStyle = '#efeeeb'; for (const c of clumps) { F.beginPath(); F.ellipse(c.x, c.y, c.r, c.r * .82, c.k, 0, 6.3); F.fill() }
    for (const e of ents) { e.place(); if (e.kind === 'man') { const dx = ptr.x - e.x, dy = ptr.y - e.y + 74, l = Math.hypot(dx, dy) || 1, q = Math.min(1, l / 160); e.el.style.setProperty('--fx', dx / l * 4 * q + 'px'); e.el.style.setProperty('--fy', dy / l * 2.6 * q + 'px') } }
  };
  let last = 0; const loop = n => { if (dead) return; raf = requestAnimationFrame(loop); const dt = Math.min(.033, (n - last) / 1000 || .016); last = n; if (paused) return; step(dt); draw() };
  let due = 0; const soon = () => { if (!due) due = setTimeout(() => { due = 0; scan() }, 160) };
  const mo = new MutationObserver(l => { if (l.some(m => !world.contains(m.target))) soon() });
  const onSize = () => { if (W !== document.documentElement.clientWidth || Math.abs(H - innerHeight) > 120) size(); soon() };
  size(); scan(); mo.observe(document.body, { childList: true, subtree: true }); addEventListener('resize', onSize); raf = requestAnimationFrame(loop);
  const clean = () => { const m = ents.filter(e => e.kind === 'man'); m.slice(1).forEach(e => e.gone()); ents.filter(e => e.kind === 'ball').forEach(e => e.gone()) };

  return {
    destroy() { dead = true; cancelAnimationFrame(raf); clearTimeout(due); mo.disconnect(); removeEventListener('resize', onSize); removeEventListener('pointermove', onMove); world.replaceChildren() },
    page(k) { if (k !== pageKey) home = true; pageKey = k; soon() }, scan, speak(f) { onSpeak = f }, say(s) { ents.find(e => e.kind === 'man')?.speak(s) },
    amount(v) { amount = v; count() }, still(v) { still = v; count() }, wind() { gust = Math.random() < .5 ? -420 : 420 },
    lights(l) { lights = l.map(x => ({ ...x, a: 0, v: 0 })) },
    refill() { for (const b of banks) b.fill(1.5) }, clear() { banks.forEach(sweep) }, reset() { clean(); for (const b of banks) b.fill(1) },
    cheer(s) { for (const e of ents) if (e.kind === 'man') e.hop(); this.say(s); if (!still) for (const b of banks) for (let i = 0; i < 3; i++) clumps.push({ x: b.x + Math.random() * b.w, y: Math.max(scrollY - 20, b.y - 220 - Math.random() * 90), vx: 0, vy: 0, v: 70, r: 4, k: 1 }) },
    stage(s) { stage = s; for (const e of ents) if (e.kind === 'man') { e.el.classList.remove('s0', 's1', 's2'); e.el.classList.add('s' + s) } },
    debug: () => ({ S, cy, paused, banks: banks.map(b => [Math.round(b.x), Math.round(b.y), Math.round(b.w), b.cap]), ents: ents.map(e => [e.kind, Math.round(e.x), Math.round(e.y), !!e.on, Math.round(e.load)]), clumps: clumps.length }),
  };
}

export type Snow = ReturnType<typeof createSnow>
