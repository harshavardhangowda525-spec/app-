// POST /api/voice { audio: dataURL, today: 'YYYY-MM-DD', weekday, leads: [names] } + header x-ai-key (Groq gsk_)
// → { transcript, items: [...] }. Speech-to-text with Groq Whisper, then one LLM call splits it into Kairo actions.
// Nothing is stored or logged on the server.
const GROQ = 'https://api.groq.com/openai/v1'
const STT_MODELS = ['whisper-large-v3-turbo', 'whisper-large-v3']
const LLM_MODELS = ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'qwen/qwen3.8-27b']
const APP_ORIGINS = ['https://localhost', 'capacitor://localhost', 'http://localhost']

const SYSTEM = (today, weekday, leads) => `You turn a short spoken note from an Indian student-founder into structured Kairo app actions.
Today is ${weekday} ${today}. Known CRM leads: ${leads.length ? leads.join(', ') : '(none)'}.
Return ONLY JSON: {"items":[...]} where each item is ONE of:
{"type":"lead","name":"person or business (match a known lead if it's clearly the same)","stage":"New|Contacted|Interested|Demo|Proposal|Won|Lost|null","followUp":"YYYY-MM-DD or null","note":"short"}
{"type":"meal","title":"what was eaten","kcal":0,"protein":0,"carbs":0,"fat":0}   (estimate realistic Indian home portions: chapati ~110 kcal each, rice cup ~200)
{"type":"expense","amount":0,"category":"Food|Travel|Gym & health|Education|Business|Subscriptions|Shopping|Family|Other","note":"short"}   (₹; fuel/auto/bus → Travel)
{"type":"deadline","title":"","due":"YYYY-MM-DD","hours":0}   (assignments / client work with a due day; hours null if not said)
{"type":"task","title":"short to-do for today"}
{"type":"water","glasses":0}
Rules: resolve relative dates ("Tuesday" = the next Tuesday after today, "tomorrow") to YYYY-MM-DD. Split multiple things into multiple items. Ignore filler. If nothing actionable, return {"items":[]}.`

async function transcribe(key, audio) {
  const m = /^data:(audio\/[\w.+-]+)(?:;[^,]*)?;base64,(.+)$/s.exec(audio)
  if (!m) throw Object.assign(new Error('Bad audio'), { status: 400 })
  const buf = Buffer.from(m[2], 'base64')
  const ext = m[1].includes('mp4') || m[1].includes('m4a') ? 'm4a' : m[1].includes('ogg') ? 'ogg' : m[1].includes('wav') ? 'wav' : 'webm'
  let last = 'Transcription failed'
  for (const model of STT_MODELS) {
    const fd = new FormData()
    fd.append('file', new Blob([buf], { type: m[1].split(';')[0] }), `note.${ext}`)
    fd.append('model', model)
    fd.append('response_format', 'json')
    fd.append('temperature', '0')
    const r = await fetch(`${GROQ}/audio/transcriptions`, { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: fd })
    const body = await r.json().catch(() => ({}))
    if (r.ok) return String(body.text || '').trim()
    last = body?.error?.message || `Groq error ${r.status}`
    if (r.status === 401 || r.status === 403 || r.status === 429) throw Object.assign(new Error(last), { status: r.status })
  }
  throw Object.assign(new Error(last), { status: 502 })
}

function parseJson(text) {
  const s = String(text || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```(?:json)?/gi, '').trim()
  try { return JSON.parse(s) } catch { /* */ }
  const a = s.indexOf('{'), b = s.lastIndexOf('}')
  return a >= 0 && b > a ? JSON.parse(s.slice(a, b + 1)) : { items: [] }
}

async function understand(key, transcript, today, weekday, leads) {
  let last = 'Could not understand'
  for (const model of LLM_MODELS) {
    const r = await fetch(`${GROQ}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model, temperature: 0.1, max_tokens: 1500, response_format: { type: 'json_object' },
        ...(model.includes('gpt-oss') ? { reasoning_effort: 'low' } : {}),
        messages: [{ role: 'system', content: SYSTEM(today, weekday, leads) }, { role: 'user', content: transcript }],
      }),
    })
    const body = await r.json().catch(() => ({}))
    if (r.ok) { const j = parseJson(body?.choices?.[0]?.message?.content); return Array.isArray(j.items) ? j.items : [] }
    last = body?.error?.message || `Groq error ${r.status}`
    if (r.status === 401 || r.status === 403 || r.status === 429) throw Object.assign(new Error(last), { status: r.status })
  }
  throw Object.assign(new Error(last), { status: 502 })
}

export default async function handler(req, res) {
  const origin = req.headers.origin
  if (origin && APP_ORIGINS.includes(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-ai-key'); res.setHeader('Vary', 'Origin') }
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const key = req.headers['x-ai-key']
  if (!key || typeof key !== 'string' || !key.startsWith('gsk_')) return res.status(400).json({ error: 'Voice capture needs a Groq key (gsk_…) in Settings.' })
  const { audio, today, weekday, leads = [], text } = req.body || {}
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today || '')) return res.status(400).json({ error: 'Missing date.' })
  if (!text && (typeof audio !== 'string' || audio.length > 6_000_000)) return res.status(400).json({ error: 'Send a short voice note (under ~2 minutes).' })
  try {
    const transcript = text ? String(text).slice(0, 2000) : await transcribe(key, audio)
    if (!transcript) return res.status(200).json({ transcript: '', items: [] })
    const items = await understand(key, transcript, today, String(weekday || ''), leads.slice(0, 200).map(String))
    return res.status(200).json({ transcript, items })
  } catch (e) {
    const status = e.status || 502
    const msg = status === 401 || status === 403 ? 'Groq rejected the API key — check it in Settings.' : status === 429 ? 'Groq rate limit reached. Try again in a minute.' : e.message
    return res.status(status === 400 ? 400 : status === 429 ? 429 : status === 401 || status === 403 ? 401 : 502).json({ error: msg })
  }
}
