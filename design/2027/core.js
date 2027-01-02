/* Shared by all five Kairo designs: the sample day, its state, text bindings, springs and a small WebGL2 runner. */
const K = (() => {
  const min = s => { const [a, b] = s.split(':'); return a * 60 + +b }
  const B = `wake|05:00|05:15|Wake up and hydrate|Personal|1|A glass of water before anything else
read|05:15|05:45|Morning reading|Reading|2|The Lean Startup
manifest|06:00|06:15|Morning manifestation|Mindset|1|Three calm minutes, then the goals
study|06:15|07:15|NIOS study session|Education|6|Economics, chapter 4
trade|07:15|07:45|Trading practice|Trading|3|Paper trades only
gym|07:45|08:45|Gym and cardio|Fitness|8|Back and biceps
bath|08:45|09:15|Bath and breakfast|Recovery|1|Ready to call by 9:15
calls|09:15|12:15|Calling session|Business|10|Three hours straight, one hundred calls
lunch|12:15|12:50|Lunch, then the café|Recovery|1|Leave by 12:40
outreach|12:50|13:50|Live outreach|Business|7|At the café, face to face
code|13:50|14:50|Coding at the café|Development|6|Ship one small thing
home|14:50|15:00|Back home|Recovery|1|Ten minutes
theory|15:00|16:00|Coding fundamentals|Development|5|Concepts and notes
academic|16:00|17:00|Academic study|Education|6|Coursework and assignments
dev|17:15|19:15|Deep development|Development|10|Two hours, no messages
dinner|19:15|19:45|Dinner|Recovery|1|Away from the desk
meet|19:45|20:45|Client meetings|Business|6|Proposals and follow-ups
research|20:45|21:15|Research|Research|3|One question, one answer
journal|21:15|21:30|Daily journal|Reflection|2|What worked, what did not
night|21:30|21:45|Night manifestation|Mindset|1|Close the day`.split('\n').map((l, i) => { const [id, s, e, title, cat, w, desc] = l.split('|'); return { i, id, s: min(s), e: min(e), title, cat, w: +w, desc } })
  const week = [['Mon', 82, 96], ['Tue', 74, 81], ['Wed', 91, 104], ['Thu', 68, 72], ['Fri', 88, 100], ['Sat', 79, 0], ['Sun', 61, 0]].map(([d, p, c]) => ({ d, p, c }))
  const S = { view: 'day', now: 640, v: 640, done: new Set(B.slice(0, 7).map(b => b.id)), calls: 42, len: 45, left: 45 * 60, run: false, day: 2 }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const clock = m => { m = Math.round(m); const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
  const dur = m => { m = Math.max(0, Math.round(m)); return m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h` }
  const at = v => B.find(b => v >= b.s && v < b.e) || B.find(b => b.s > v) || B[B.length - 1]
  const sel = () => at(S.v), next = b => B[b.i + 1], subs = [], ticks = []
  const when = b => S.now >= b.s && S.now < b.e ? `${dur(b.e - S.now)} left` : S.now < b.s ? `in ${dur(b.s - S.now)}` : S.done.has(b.id) ? 'finished' : 'missed'
  const T = {
    now: () => clock(S.now), clock: () => clock(S.v), title: () => sel().title, desc: () => sel().desc, range: () => `${clock(sel().s)} to ${clock(sel().e)}`, when: () => when(sel()),
    next: () => next(sel())?.title ?? 'Sleep', nextat: () => clock(next(sel())?.s ?? 1305), donelabel: () => S.done.has(sel().id) ? 'Undo' : 'Mark done', count: () => `${S.done.size} of ${B.length} done`,
    calls: () => S.calls, callsleft: () => S.calls >= 100 ? 'Target reached' : `${100 - S.calls} to go`, timer: () => `${Math.floor(S.left / 60)}:${String(Math.ceil(S.left) % 60).padStart(2, '0')}`, play: () => S.run ? 'Pause' : S.left < S.len * 60 ? 'Resume' : 'Start',
    weekday: () => ({ Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' })[week[S.day].d], pct: () => week[S.day].p + '%', wcalls: () => week[S.day].c ? `${week[S.day].c} calls made` : 'No calling session', avg: () => Math.round(week.reduce((a, d) => a + d.p, 0) / 7) + '%',
  }
  const paint = why => {
    document.querySelectorAll('[data-t]').forEach(e => { const t = String(T[e.dataset.t]()); if (e.textContent !== t) e.textContent = t })
    document.querySelectorAll('[data-view]').forEach(e => { const on = e.dataset.view === S.view; e.classList.toggle('on', on); e.inert = !on })
    document.querySelectorAll('[data-go]').forEach(e => e.dataset.go === S.view ? e.setAttribute('aria-current', 'page') : e.removeAttribute('aria-current'))
    document.querySelectorAll('[data-len]').forEach(e => e.setAttribute('aria-pressed', +e.dataset.len === S.len))
    document.body.dataset.on = S.view; document.body.classList.toggle('away', at(S.now) !== sel())
    subs.forEach(f => f(why))
  }
  const act = {
    go(v) { S.view = v; paint('view') }, seek(v) { S.v = Math.max(300, Math.min(1304, v)); paint('seek') }, pick(id) { act.seek(B.find(b => b.id === id).s) },
    done(id = sel().id) { const was = S.done.has(id); was ? S.done.delete(id) : S.done.add(id); navigator.vibrate?.(12); paint(was ? 'undo' : 'done') },
    call(n) { S.calls = Math.max(0, Math.min(100, S.calls + n)); navigator.vibrate?.(8); paint('call') }, play() { if (S.left <= 0) S.left = S.len * 60; S.run = !S.run; paint('play') }, len(n) { S.len = n; S.left = n * 60; S.run = false; paint('len') },
    day(i) { S.day = i; paint('week') }, now() { act.seek(S.now) },
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-go],[data-act],[data-len],[data-pick],[data-day]'); if (!b) return; const d = b.dataset
    if (d.go) act.go(d.go); else if (d.len) act.len(+d.len); else if (d.pick) act.pick(d.pick); else if (d.day) act.day(+d.day)
    else ({ done: () => act.done(), focus: () => act.go('focus'), now: act.now, plus: () => act.call(1), minus: () => act.call(-1), play: act.play, prev: () => act.seek((B[sel().i - 1] || B[0]).s), next: () => act.seek((B[sel().i + 1] || sel()).s) })[d.act]?.()
  })
  /* springs: s.to is the target, s.x the value */
  const springs = [], spring = (x = 0, k = 120, c = 18) => { const s = { x, to: x, v: 0, k, c, jump(n) { s.x = s.to = n; s.v = 0 } }; springs.push(s); return s }
  let last = performance.now(), sec = 0
  const loop = n => {
    requestAnimationFrame(loop); const raw = (n - last) / 1000; last = n; const dt = Math.min(raw, .05); if (dt <= 0) return
    for (const s of springs) { if (still) { s.x = s.to; continue } for (let i = 0; i < 3; i++) { s.v += ((s.to - s.x) * s.k - s.v * s.c) * dt / 3; s.x += s.v * dt / 3 } }
    if (S.run) { S.left -= raw; if (S.left <= 0) { S.left = 0; S.run = false } if (Math.ceil(S.left) !== sec) { sec = Math.ceil(S.left); paint('tick') } }
    ticks.forEach(f => f(dt, n / 1000))
  }
  requestAnimationFrame(loop)
  const pointer = { x: innerWidth * .6, y: innerHeight * .3 }; addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY }, { passive: true })

  const compile = (gl, vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h) } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return p }
  const setter = (gl, p) => { const c = {}; return u => { for (const k in u) { const l = c[k] ??= gl.getUniformLocation(p, k), v = u[k]; if (!l) continue; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.s) gl[`uniform${v.s}fv`](l, v.a); else gl[`uniform${v.length}fv`](l, v) } } }
  /* Keeps drawing smooth: lowers the resolution when frames are slow. */
  const sizer = (cv, lo, hi) => { let q = Math.min(devicePixelRatio || 1, hi), acc = 0, n = 0; lo = Math.min(lo, q); return { get q() { return q }, fit() { const w = Math.round(innerWidth * q), h = Math.round(innerHeight * q); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; return true } }, time(dt) { acc += dt; if (++n === 40) { if (acc / 40 > .024 && q > lo) q = Math.max(lo, q * .82); acc = n = 0 } } } }
  const HEAD = `#version 300 es
precision highp float; uniform vec2 R; uniform float T,Q; out vec4 O;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
#define PX vec2(gl_FragCoord.x/Q,R.y-gl_FragCoord.y/Q)
`
  /* full-screen fragment shader, in CSS pixels from the top left */
  const shade = (cv, body, uni, { lo = .6, hi = 1.5, tex } = {}) => {
    const gl = cv.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' }); if (!gl) { document.body.classList.add('nogl'); return }
    const p = compile(gl, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}', HEAD + body), set = setter(gl, p), z = sizer(cv, lo, hi)
    gl.bindVertexArray(gl.createVertexArray()); gl.useProgram(p)
    const tx = (tex || []).map((n, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.uniform1i(gl.getUniformLocation(p, n), i); return i })
    ticks.push((dt, t) => { if (document.hidden) return; z.fit(); z.time(dt); const u = uni(dt, t, (i, src) => { gl.activeTexture(gl.TEXTURE0 + tx[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src) }); gl.viewport(0, 0, cv.width, cv.height); set({ R: [innerWidth, innerHeight], T: still ? 3 : t, Q: cv.width / innerWidth, ...u }); gl.drawArrays(gl.TRIANGLES, 0, 3) })
  }
  addEventListener('keydown', e => { if (e.target.matches('input')) return; if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { if (S.view === 'day') { e.preventDefault(); act.seek((B[sel().i + 1] || sel()).s) } } if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { if (S.view === 'day') { e.preventDefault(); act.seek((B[sel().i - 1] || B[0]).s) } } })
  setInterval(() => { const live = S.v === S.now; S.now = Math.min(1304, S.now + 1); if (live) S.v = S.now; paint('minute') }, 60000)
  return { B, S, week, act, clock, dur, at, sel, next, when, still, pointer, spring, shade, compile, setter, sizer, HEAD, on: f => subs.push(f), tick: f => ticks.push(f), start: () => paint('start') }
})()
