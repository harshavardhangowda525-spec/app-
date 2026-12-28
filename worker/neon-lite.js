// Tiny stand-in for @neondatabase/serverless's `neon()` (tagged-template queries over Neon's HTTP SQL API).
// Used only in the Cloudflare Worker bundle (esbuild alias) to keep the script small. Same Neon database.
const JSON_T = new Set([114, 3802]), INT_T = new Set([20, 21, 23, 26]), BOOL_T = 16

function parse(v, t) {
  if (v === null || v === undefined) return null
  if (JSON_T.has(t)) return JSON.parse(v)
  if (t === BOOL_T) return v === 't' || v === 'true'
  if (INT_T.has(t)) return t === 20 ? v : Number(v)
  if (t === 1184 || t === 1114) return new Date(v.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00') + (t === 1114 ? 'Z' : ''))
  return v
}

export function neon(url) {
  const host = new URL(url.replace(/^postgres(ql)?:/, 'https:')).hostname
  return async function sql(strings, ...values) {
    let query
    if (typeof strings === 'string') { query = strings; values = values[0] || [] } // sql('… $1', [params])
    else { query = strings[0]; for (let i = 0; i < values.length; i++) query += '$' + (i + 1) + strings[i + 1] }
    const params = values.map(v => (v === undefined ? null : v instanceof Date ? v.toISOString() : typeof v === 'object' && v !== null ? JSON.stringify(v) : v))
    const send = () => fetch(`https://${host}/sql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': url, 'Neon-Raw-Text-Output': 'true', 'Neon-Array-Mode': 'false' },
      body: JSON.stringify({ query, params }),
    })
    let r
    try { r = await send(); if (r.status >= 500) throw new Error(`Neon ${r.status}`) } // waking compute / transient — retry once
    catch { await new Promise(res => setTimeout(res, 400)); r = await send() }
    const body = await r.json().catch(() => ({}))
    if (!r.ok) throw Object.assign(new Error(body.message || `Database error (${r.status})`), { code: body.code })
    const fields = body.fields || []
    return (body.rows || []).map(row => { const o = {}; for (const f of fields) o[f.name] = parse(row[f.name], f.dataTypeID); return o })
  }
}
