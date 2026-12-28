// Cloudflare Worker entry: serves the built PWA (static assets) and runs the same /api handlers
// that Vercel runs, through a tiny req/res adapter. Cron trigger sends due push reminders.
import analyzeMeal from '../api/analyze-meal.js'
import auth from '../api/auth.js'
import coach from '../api/coach.js'
import push from '../api/push.js'
import sync from '../api/sync.js'
import voice from '../api/voice.js'

const NEXT_KEY = 'meta:push-next'
const ROUTES = { 'analyze-meal': analyzeMeal, auth, coach, push, sync, voice }

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-ai-key, x-xai-key, x-ai-key-backup, x-ai-provider, x-ai-backup-provider',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
}

function loadEnv(env) {
  globalThis.process ??= { env: {} }
  process.env ??= {}
  for (const [k, v] of Object.entries(env)) if (typeof v === 'string') process.env[k] = v
}

async function runHandler(handler, request) {
  const url = new URL(request.url)
  const headers = {}
  request.headers.forEach((v, k) => { headers[k] = v })
  let body
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    const text = await request.text()
    try { body = text ? JSON.parse(text) : undefined } catch { body = text }
  }
  const req = { method: request.method, headers, query: Object.fromEntries(url.searchParams), body, url: url.pathname + url.search }

  return new Promise((resolve, reject) => {
    let status = 200
    const out = new Headers(CORS)
    const res = {
      status(c) { status = c; return res },
      setHeader(k, v) { out.set(k, String(v)); return res },
      getHeader(k) { return out.get(k) },
      json(o) { out.set('Content-Type', 'application/json'); resolve(new Response(JSON.stringify(o), { status, headers: out })); return res },
      send(b) { resolve(new Response(typeof b === 'string' || b instanceof Uint8Array ? b : JSON.stringify(b), { status, headers: out })); return res },
      end(b) { resolve(new Response(status === 204 ? null : (b ?? null), { status, headers: out })); return res },
    }
    Promise.resolve(handler(req, res)).then(() => resolve(new Response(null, { status: status === 200 ? 204 : status, headers: out })), reject)
  })
}

// Exercise photos (~9 MB) are served from the public GitHub repo and cached at the edge,
// so the Worker's own asset upload stays small.
const EX_SRC = 'https://raw.githubusercontent.com/harshavardhangowda525-spec/app-/claude/orbit-personal-rebuild-jltkor/public'
async function exPhoto(url, ctx) {
  if (!/^\/ex\/[A-Za-z0-9_\-]+\/[01]\.webp$/.test(url.pathname)) return new Response('Not found', { status: 404 })
  const cache = caches.default
  const key = new Request(url.origin + url.pathname)
  const hit = await cache.match(key)
  if (hit) return hit
  const r = await fetch(EX_SRC + url.pathname, { cf: { cacheTtl: 86400 * 30, cacheEverything: true } })
  if (!r.ok) return new Response('Not found', { status: 404 })
  const res = new Response(r.body, { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=2592000, immutable' } })
  ctx.waitUntil(cache.put(key, res.clone()))
  return res
}

// Static PWA files live in Workers KV (key = path), uploaded by the deploy script through /__deploy.
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', svg: 'image/svg+xml', ico: 'image/x-icon', webp: 'image/webp', jpg: 'image/jpeg', txt: 'text/plain; charset=utf-8', woff2: 'font/woff2', apk: 'application/vnd.android.package-archive' }
const typeOf = p => TYPES[p.split('.').pop().toLowerCase()] || 'application/octet-stream'
function cacheFor(p) {
  if (p === '/sw.js' || p === '/index.html' || p === '/manifest.webmanifest' || p === '/registerSW.js' || p === '/push-sw.js') return 'no-cache'
  if (p.startsWith('/assets/')) return 'public, max-age=31536000, immutable'
  return 'public, max-age=3600'
}
async function serveStatic(request, env, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 })
  let path = decodeURIComponent(url.pathname)
  if (path.endsWith('/')) path += 'index.html'
  let buf = await env.FILES.get(path, 'arrayBuffer')
  if (!buf && !/\.[a-z0-9]+$/i.test(path)) { path = '/index.html'; buf = await env.FILES.get(path, 'arrayBuffer') } // SPA fallback
  if (!buf) return new Response('Not found', { status: 404 })
  const headers = { 'Content-Type': typeOf(path), 'Cache-Control': cacheFor(path), 'X-Content-Type-Options': 'nosniff' }
  if (path.endsWith('.apk')) { headers['Content-Disposition'] = 'attachment; filename="Kairo.apk"'; headers['Cache-Control'] = 'no-cache' }
  return new Response(request.method === 'HEAD' ? null : buf, { headers })
}
async function deployFile(request, env, url) {
  if (!env.DEPLOY_KEY || request.headers.get('x-deploy-key') !== env.DEPLOY_KEY) return new Response('Forbidden', { status: 403 })
  const path = url.pathname.slice('/__deploy'.length)
  if (request.method === 'PUT') { await env.FILES.put(path, await request.arrayBuffer()); return new Response('ok') }
  if (request.method === 'DELETE') { await env.FILES.delete(path); return new Response('ok') }
  if (request.method === 'GET') { const l = await env.FILES.list({ limit: 1000 }); return Response.json(l.keys.map(k => k.name)) }
  return new Response('Method not allowed', { status: 405 })
}

export default {
  async fetch(request, env, ctx) {
    loadEnv(env)
    const url = new URL(request.url)
    const m = url.pathname.match(/^\/api\/([a-z-]+)\/?$/)
    if (m) {
      const handler = ROUTES[m[1]]
      if (!handler) return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: { 'Content-Type': 'application/json' } })
      if (request.method === 'OPTIONS' && m[1] !== 'analyze-meal' && m[1] !== 'voice') return new Response(null, { status: 204, headers: CORS })
      try {
        const resp = await runHandler(handler, request)
        if (m[1] === 'push' && request.method === 'POST') await env.FILES.delete(NEXT_KEY) // new/snoozed reminders → recheck
        return resp
      }
      catch (e) { return new Response(JSON.stringify({ error: 'Server error — please try again.' }), { status: 500, headers: { 'Content-Type': 'application/json', ...CORS } }) }
    }
    if (url.pathname.startsWith('/ex/') && request.method === 'GET') return exPhoto(url, ctx)
    if (url.pathname.startsWith('/__deploy/')) return deployFile(request, env, url)
    return serveStatic(request, env, url)
  },

  // Runs every minute. Neon (free plan) should sleep when idle, so the database is only touched
  // when a reminder is actually due: the earliest pending time is cached in KV.
  async scheduled(event, env, ctx) {
    loadEnv(env)
    const next = Number(await env.FILES.get(NEXT_KEY))
    if (next && Date.now() < next - 60_000) return
    await runHandler(push, new Request('https://kairo.internal/api/push?tick=1'))
    const { db } = await import('../api/_lib.js')
    const [row] = await db()`SELECT min(at) AS at FROM kairo_push_queue WHERE sent_at IS NULL AND at > now() - interval '40 minutes'`
    await env.FILES.put(NEXT_KEY, String(Math.min(row?.at ? new Date(row.at).getTime() : Infinity, Date.now() + 30 * 60_000)))
  },
}
