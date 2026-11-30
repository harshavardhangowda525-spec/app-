// Kairo meal-photo relay. Providers by key prefix: AIza… = Google Gemini (recommended), gsk_ = Groq, xai- = xAI Grok.
// The user's key(s) arrive in `x-ai-key` (+ optional `x-ai-key-backup`) from their own device and are forwarded once.
// Nothing is stored or logged: no key, no photo, no result.
const PROVIDERS = {
  // fallbacks only — the live list from Google (newest flash first, then flash-lite) is used when available
  gemini: { name: 'Gemini', kind: 'gemini', models: ['gemini-flash-latest', 'gemini-flash-lite-latest'] },
  groq: {
    name: 'Groq', kind: 'openai',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    modelsUrl: 'https://api.groq.com/openai/v1/models',
    models: ['qwen/qwen3.8-27b'],
    vision: /qwen3\.\d+-27b|vision|[-_/]vl\b|-vl-|muse|llava|llama-4|gemma-?3/i,
    jsonMode: true,
  },
  xai: {
    name: 'xAI', kind: 'openai',
    url: 'https://api.x.ai/v1/chat/completions',
    modelsUrl: 'https://api.x.ai/v1/models',
    models: ['grok-4', 'grok-2-vision-1212'],
    vision: /vision|grok-4|grok-5/i,
    jsonMode: false,
  },
}
// The app says which box a key came from (x-ai-provider); prefixes are only a fallback — Google issues AIza… and newer AQ.… keys.
const providerFor = (key, hint) => (['gemini', 'groq', 'xai'].includes(hint) ? hint : /^(AIza|AQ\.)/.test(key) ? 'gemini' : key.startsWith('gsk_') ? 'groq' : 'xai')
// Google API keys go in x-goog-api-key; if a newer-format key is refused there, retry it as a Bearer token.
async function googleFetch(url, key, init = {}) {
  const r = await fetch(url, { ...init, headers: { ...(init.headers || {}), 'x-goog-api-key': key } })
  if (r.status !== 401 && r.status !== 403 && r.status !== 400) return r
  const peek = await r.clone().json().catch(() => ({}))
  if (r.status === 400 && !/api key|API_KEY|credential|auth/i.test(peek?.error?.message || '')) return r
  const r2 = await fetch(url, { ...init, headers: { ...(init.headers || {}), Authorization: `Bearer ${key}` } })
  return r2.ok || r2.status === 429 ? r2 : r
}

// The Android app (Capacitor) runs on https://localhost; allow it (and only it) cross-origin.
const APP_ORIGINS = ['https://localhost', 'capacitor://localhost', 'http://localhost']

const CUES = `
Commonly confused — decide by these cues:
- Roti / chapati / phulka: FLAT thin round disc (2-3 mm), matte wheat-brown, scattered dark-brown char spots or puffed blisters, often folded into halves/quarters or stacked. NOT idli.
- Idli: THICK white puffy steamed cake (2-3 cm), smooth spongy surface, no browning, dome/UFO shape, served with sambar/chutney.
- Dosa: very thin large crêpe, golden-brown crisp, usually rolled/folded into a cone or long tube.
- Paratha: like roti but thicker, flaky layers, shiny with ghee/oil, golden patches; stuffed ones show filling at edges.
- Naan: thicker, oval/teardrop, bubbly with charred bubbles, often brushed with butter.
- Puri: small deep-fried, puffed balloon or golden blistered and shiny.
- Uttapam: thick pancake with visible onion/tomato toppings. Appam: lacy crisp edges, soft white centre.
- Rice (white grains) vs upma (semolina, yellowish crumbly) vs poha (flattened flakes, yellow, peanuts) vs khichdi (mushy rice+dal).
- Dal (smooth yellow/orange lentil liquid) vs sambar (thinner, with vegetable pieces, reddish) vs rajma (red kidney beans) vs chole (brown chickpeas) vs kadhi (pale yellow, yogurt-based).
- Paneer (white cubes, firm, may be in gravy) vs tofu vs chicken (fibrous, off-white/brown) vs egg (white with yellow yolk).
- Curd/raita (white, creamy) vs chutney (green/white/red paste, small portion).
`

const PROMPT = catalog => `You are an expert in Indian home food. Identify every food in this photo.

Work in this order:
1. LOOK first. For each item note shape, thickness, texture, colour, browning/char marks, oil sheen, what it sits in. Write this in "seen".
2. Only then name it, using the visual rules below. Never guess a dish the visual evidence does not support.
${CUES}
Counting: count flatbreads, idlis, eggs and pieces exactly (look for stacked or folded pieces). For bowls/plates/glasses pick size S, M or L against a normal Indian home katori (~150 g), plate or glass.

Kairo nutrition table (id=name (unit)): ${catalog || '(none)'}

Reply with ONLY a JSON object, no markdown:
{"seen":"…","title":"short dish name","confidence":"low|medium|high","items":[{"food_id":"table id or null","name":"plain English (Indian name)","count":1,"size":"S|M|L","p":0.8,"alternatives":[{"food_id":"","name":"","p":0.1}],"grams":0,"kcal":0,"protein":0,"carbs":0,"fat":0}]}
Rules: use a table food_id whenever one matches; "count" is in that food's unit (pieces for breads, bowls for curries, cups for rice). "p" is your probability for the main guess; list up to 2 visually similar alternatives with table ids. Always also fill grams/kcal/protein/carbs/fat as your own estimate for the whole item (used when food_id is null). If it is not food, reply {"seen":"","title":"Not food","items":[],"confidence":"low"}.`

export function parseJson(text) {
  let s = String(text || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```(?:json)?/gi, '').trim()
  try { return JSON.parse(s) } catch { /* fall through */ }
  const candidates = s.match(/\{[\s\S]*\}/g) || []
  for (const c of candidates.reverse()) { try { const o = JSON.parse(c); if (o && typeof o === 'object') return o } catch { /* next */ } }
  const first = s.indexOf('{'), last = s.lastIndexOf('}')
  if (first >= 0 && last > first) return JSON.parse(s.slice(first, last + 1))
  throw new Error('The AI reply was not valid JSON')
}

const isModelError = (status, msg) =>
  status === 404 || /model|decommission|deprecat|not found|does not exist|not supported|unsupported|vision|image/i.test(msg || '')

async function callOpenAI(prov, key, model, image, prompt, useJson) {
  const r = await fetch(prov.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model, temperature: 0.1, max_tokens: 3000,
      ...(useJson ? { response_format: { type: 'json_object' } } : {}),
      messages: [{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: image } }] }],
    }),
  })
  const body = await r.json().catch(() => ({}))
  return { ok: r.ok, status: r.status, text: body?.choices?.[0]?.message?.content, msg: body?.error?.message || (typeof body?.error === 'string' ? body.error : '') }
}

// Gemini 2.5+/3 "think" by default: slow (20-40 s) and the thinking eats the output budget, cutting the JSON short.
// Food recognition doesn't need it — turn it off (2.5: budget 0) or down (3.x: level low).
const thinkingFor = model => (/gemini-2\.5/.test(model) ? { thinkingBudget: 0 } : /gemini-[3-9]/.test(model) ? { thinkingLevel: 'low' } : null)

async function callGemini(key, model, image, prompt, withThinkingCfg = true, timeoutMs = 22000) {
  const m = /^data:(image\/[\w.+-]+);base64,(.+)$/s.exec(image)
  const thinking = withThinkingCfg ? thinkingFor(model) : null
  const r = await googleFetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, key, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }, { inline_data: { mime_type: m ? m[1] : 'image/jpeg', data: m ? m[2] : image } }] }],
      generationConfig: { temperature: 0.1, responseMimeType: 'application/json', maxOutputTokens: 8192, ...(thinking ? { thinkingConfig: thinking } : {}) },
    }),
  })
  const body = await r.json().catch(() => ({}))
  // a model that doesn't accept this thinking setting → retry once without it
  if (!r.ok && thinking && /thinking/i.test(body?.error?.message || '')) return callGemini(key, model, image, prompt, false, timeoutMs)
  const text = (body?.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('')
  console.log(JSON.stringify({ at: 'gemini', model, status: r.status, finish: body?.candidates?.[0]?.finishReason, chars: text.length, err: body?.error?.message?.slice(0, 160) }))
  return { ok: r.ok && !!text, status: r.ok && !text ? 502 : r.status, text, msg: body?.error?.message || (r.ok && !text ? 'Empty reply (blocked or no candidates)' : '') }
}

let geminiLatest = null
/** Newest Gemini "flash" vision model the key can use (e.g. gemini-3-flash before gemini-2.5-flash). */
async function geminiModels(key) {
  if (geminiLatest?.length) return geminiLatest
  try {
    const r = await googleFetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', key)
    const j = await r.json()
    const ver = id => Number((/gemini-(\d+(?:\.\d+)?)/.exec(id) || [])[1] || 0)
    const all = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''))
      .filter(id => !/image|tts|live|audio|exp|preview|embedding|thinking/i.test(id))
    const flash = all.filter(id => /^gemini-[\d.]+-flash(-\d{3})?$/.test(id)).sort((a, b) => ver(b) - ver(a))
    const lite = all.filter(id => /^gemini-[\d.]+-flash-lite(-\d{3})?$/.test(id)).sort((a, b) => ver(b) - ver(a))
    // newest two flash (busy spikes hit one model at a time), then the lighter flash-lite as a fast fallback
    const ids = [...flash.slice(0, 2), ...lite.slice(0, 1)]
    // only cache a successful listing; otherwise retry discovery next time
    const list = [...new Set([...ids, ...PROVIDERS.gemini.models])]
    if (ids.length) geminiLatest = list
    return list
  } catch { return [...PROVIDERS.gemini.models] }
}

async function discoverOpenAI(prov, key, tried) {
  try {
    const r = await fetch(prov.modelsUrl, { headers: { Authorization: `Bearer ${key}` } })
    if (!r.ok) return []
    const j = await r.json()
    return (j?.data || []).map(m => m.id).filter(id => prov.vision.test(id) && !tried.has(id)).slice(0, 4)
  } catch { return [] }
}

/** Try one provider; returns {ok, parsed, model} or {ok:false, status, error}. */
async function runProvider(key, image, prompt, preferredModel, hint, budgetMs = 34000) {
  const t0 = Date.now()
  const prov = PROVIDERS[providerFor(key, hint)]
  const tried = new Set()
  // copy: the cached model list must never be consumed by shift()
  let queue = prov.kind === 'gemini' ? [...(await geminiModels(key))] : (preferredModel ? [preferredModel, ...prov.models.filter(m => m !== preferredModel)] : [...prov.models])
  let discovered = prov.kind === 'gemini', lastErr = 'Unknown error', lastStatus = 502
  while (queue.length) {
    const left = budgetMs - (Date.now() - t0)
    if (left < 4000) { lastErr = lastErr === 'Unknown error' ? `${PROVIDERS[providerFor(key, hint)].name} is busy` : lastErr; break }
    const m = queue.shift()
    if (tried.has(m)) continue
    tried.add(m)
    try {
      let out = prov.kind === 'gemini' ? await callGemini(key, m, image, prompt, true, Math.min(15000, left - 1000)) : await callOpenAI(prov, key, m, image, prompt, prov.jsonMode)
      if (!out.ok && prov.jsonMode && /response_format|json/i.test(out.msg)) out = await callOpenAI(prov, key, m, image, prompt, false)
      if (out.ok) {
        try { return { ok: true, parsed: parseJson(out.text), model: m, provider: prov.name } }
        catch (e) { lastErr = 'The AI reply was cut off'; console.log(JSON.stringify({ at: 'parse', model: m, chars: out.text?.length })); continue }
      }
      lastErr = out.msg || `${prov.name} error ${out.status}`; lastStatus = out.status
      if (out.status === 400 && /api key|API_KEY/i.test(out.msg)) return { ok: false, status: 401, error: `${prov.name} rejected the API key. Check it in Kairo Settings.` }
      if (out.status === 401 || out.status === 403) return { ok: false, status: 401, error: `${prov.name} rejected the API key. Check it in Kairo Settings.` }
      if (out.status === 429) return { ok: false, status: 429, error: `${prov.name} rate limit / free quota reached.` }
      if (out.status === 413) return { ok: false, status: 413, error: 'Photo too large for the AI — try again.' }
      if (!isModelError(out.status, out.msg) && out.status < 500) break
    } catch (e) { lastErr = e?.name === 'TimeoutError' ? `${prov.name} took too long` : e?.message || String(e); console.log(JSON.stringify({ at: 'call', model: m, err: lastErr })) }
    if (!queue.length && !discovered) { discovered = true; queue = await discoverOpenAI(prov, key, tried) }
  }
  return { ok: false, status: lastStatus >= 400 ? lastStatus : 502, error: `Could not analyse the photo (${prov.name}): ${lastErr}` }
}

// allow slower AI replies (Vercel default can be shorter)
export const maxDuration = 60

export default async function handler(req, res) {
  const origin = req.headers.origin
  if (origin && APP_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-ai-key, x-ai-key-backup, x-ai-provider, x-ai-backup-provider, x-xai-key')
    res.setHeader('Access-Control-Max-Age', '86400')
  }
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })

  const key = req.headers['x-ai-key'] || req.headers['x-xai-key']
  const backup = req.headers['x-ai-key-backup']
  if (!key || typeof key !== 'string' || key.length < 20) return res.status(400).json({ error: 'Missing AI key — add your Gemini (or Groq) key in Kairo Settings.' })
  const { image, model, catalog } = req.body || {}
  if (typeof image !== 'string' || !image.startsWith('data:image/') || image.length > 4_000_000)
    return res.status(400).json({ error: 'Send one compressed image (data URL, under ~3 MB).' })
  const prompt = PROMPT(typeof catalog === 'string' ? catalog.slice(0, 12000) : '')

  const hint = String(req.headers['x-ai-provider'] || ''), bhint = String(req.headers['x-ai-backup-provider'] || '')
  let out = await runProvider(key.trim(), image, prompt, providerFor(key, hint) === 'gemini' ? undefined : model, hint)
  // Primary failed (quota, outage, bad model) → try the backup key once.
  if (!out.ok && typeof backup === 'string' && backup.length >= 20 && backup !== key) {
    const b = await runProvider(backup.trim(), image, prompt, undefined, bhint, 22000)
    if (b.ok) out = { ...b, fallback: true }
  }
  console.log(JSON.stringify({ at: 'done', ok: out.ok, provider: out.provider, model: out.model, fallback: !!out.fallback, items: out.parsed?.items?.length, err: out.error }))
  if (!out.ok) return res.status(out.status).json({ error: out.error })
  return res.status(200).json({ ...out.parsed, model: out.model, provider: out.provider, fallback: !!out.fallback })
}
