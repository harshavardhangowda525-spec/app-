// Kairo push reminders (Web Push, works while the app is closed).
//  POST {op:'subscribe', sub} | {op:'unsubscribe', endpoint} | {op:'queue', notices:[…]} | {op:'test'}   — signed-in user (Bearer JWT)
//  POST {op:'snooze', uid, id, sig}   — from the service worker's "Snooze 10 min" button (HMAC-signed, no login needed)
//  GET  ?tick=1                       — called every few minutes by a scheduler; sends whatever is due. Idempotent.
import webpush from 'web-push'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { db, fail, verifyToken } from './_lib.js'

const sign = (uid, id) => createHmac('sha256', process.env.KAIRO_JWT_SECRET || '').update(`push:${uid}:${id}`).digest('base64url')
const okSig = (uid, id, sig) => { const a = Buffer.from(sign(uid, id)), b = Buffer.from(String(sig || '')); return a.length === b.length && timingSafeEqual(a, b) }

function vapid() {
  const PUBLIC = process.env.VAPID_PUBLIC_KEY, PRIVATE = process.env.VAPID_PRIVATE_KEY
  if (!PUBLIC || !PRIVATE) throw Object.assign(new Error('Push is not configured on the server.'), { status: 503 })
  webpush.setVapidDetails(process.env.KAIRO_ORIGIN || 'https://kairo-chi-gilt.vercel.app', PUBLIC, PRIVATE)
}

async function deliver(sql, userId, payload) {
  const subs = await sql`SELECT endpoint, sub FROM kairo_push_subs WHERE user_id = ${userId}`
  let sent = 0
  for (const s of subs) {
    try { await webpush.sendNotification(s.sub, JSON.stringify(payload), { TTL: 1800, urgency: 'high' }); sent++ }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await sql`DELETE FROM kairo_push_subs WHERE endpoint = ${s.endpoint}` }
  }
  return sent
}

export default async function handler(req, res) {
  try {
    const sql = db()
    if (req.method === 'GET') {
      if (req.query?.tick == null) return res.status(400).json({ error: 'tick only' })
      vapid()
      const due = await sql`UPDATE kairo_push_queue SET sent_at = now()
        WHERE sent_at IS NULL AND at <= now() + interval '1 minute' AND at > now() - interval '40 minutes'
        RETURNING user_id, id, payload`
      let sent = 0
      for (const d of due) sent += await deliver(sql, d.user_id, { ...d.payload, uid: d.user_id, sig: sign(d.user_id, d.id), qid: d.id })
      await sql`DELETE FROM kairo_push_queue WHERE at < now() - interval '3 days'`
      return res.status(200).json({ due: due.length, sent })
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'GET/POST only' })
    const body = req.body || {}

    if (body.op === 'snooze') {
      if (!okSig(body.uid, body.id, body.sig)) return res.status(403).json({ error: 'bad signature' })
      const [row] = await sql`SELECT payload FROM kairo_push_queue WHERE user_id = ${body.uid} AND id = ${body.id}`
      if (!row) return res.status(404).json({ error: 'not found' })
      const nid = `${String(body.id).slice(0, 80)}~z${Date.now()}`
      await sql`INSERT INTO kairo_push_queue (id, user_id, at, payload) VALUES (${nid}, ${body.uid}, now() + interval '10 minutes', ${JSON.stringify({ ...row.payload, body: `Snoozed · ${row.payload.body || ''}`.slice(0, 200) })}::jsonb)`
      return res.status(200).json({ ok: true })
    }

    const user = verifyToken(req)
    if (!user) return res.status(401).json({ error: 'Sign in to Kairo (Settings → Account) to get reminders when the app is closed.' })

    if (body.op === 'subscribe') {
      const sub = body.sub
      if (!sub?.endpoint || !sub?.keys?.p256dh || !/^https:\/\//.test(sub.endpoint)) return res.status(400).json({ error: 'Bad subscription' })
      await sql`INSERT INTO kairo_push_subs (endpoint, user_id, sub) VALUES (${sub.endpoint}, ${user.sub}, ${JSON.stringify(sub)}::jsonb)
        ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id, sub = EXCLUDED.sub`
      return res.status(200).json({ ok: true })
    }
    if (body.op === 'unsubscribe') {
      await sql`DELETE FROM kairo_push_subs WHERE endpoint = ${String(body.endpoint || '')} AND user_id = ${user.sub}`
      return res.status(200).json({ ok: true })
    }
    if (body.op === 'queue') {
      const list = (Array.isArray(body.notices) ? body.notices : []).slice(0, 300).filter(n => n && n.id && Number.isFinite(n.at) && n.title)
        .map(n => ({ id: String(n.id).slice(0, 120), at: new Date(n.at).toISOString(), payload: { title: String(n.title).slice(0, 120), body: String(n.body || '').slice(0, 240), url: String(n.url || '/').slice(0, 300), tag: String(n.tag || n.id).slice(0, 120), actions: Array.isArray(n.actions) ? n.actions.slice(0, 2).map(a => ({ action: String(a.action).slice(0, 30), title: String(a.title).slice(0, 30) })) : [] } }))
      await sql`DELETE FROM kairo_push_queue WHERE user_id = ${user.sub} AND sent_at IS NULL`
      if (list.length) await sql`INSERT INTO kairo_push_queue (id, user_id, at, payload)
        SELECT r.id, ${user.sub}::uuid, r.at::timestamptz, r.payload FROM jsonb_to_recordset(${JSON.stringify(list)}::jsonb) AS r(id text, at text, payload jsonb)
        ON CONFLICT (user_id, id) DO NOTHING`
      return res.status(200).json({ ok: true, queued: list.length })
    }
    if (body.op === 'test') {
      vapid()
      const id = `test-${Date.now()}`
      const payload = { title: '▶ Kairo reminders are on', body: 'This is how block reminders will look.', url: '/', tag: id, actions: [{ action: 'open', title: 'Open Kairo' }, { action: 'snooze', title: 'Snooze 10 min' }] }
      await sql`INSERT INTO kairo_push_queue (id, user_id, at, payload, sent_at) VALUES (${id}, ${user.sub}, now(), ${JSON.stringify(payload)}::jsonb, now())`
      const sent = await deliver(sql, user.sub, { ...payload, uid: user.sub, sig: sign(user.sub, id), qid: id })
      return res.status(200).json({ ok: true, sent })
    }
    return res.status(400).json({ error: 'Unknown op' })
  } catch (e) { return fail(res, e) }
}
