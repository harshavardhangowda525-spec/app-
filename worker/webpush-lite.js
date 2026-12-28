// Tiny stand-in for the `web-push` package (VAPID + aes128gcm, RFC 8291/8292) using WebCrypto.
// Used only in the Cloudflare Worker bundle (esbuild alias). Same API surface Kairo uses.
const enc = new TextEncoder()
const b64uDec = s => { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(s + '='.repeat((4 - s.length % 4) % 4)); return Uint8Array.from(bin, c => c.charCodeAt(0)) }
const b64uEnc = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const concat = (...arrs) => { const out = new Uint8Array(arrs.reduce((n, a) => n + a.length, 0)); let o = 0; for (const a of arrs) { out.set(a, o); o += a.length } return out }

let vapid = null
function setVapidDetails(subject, publicKey, privateKey) { vapid = { subject, publicKey, privateKey } }

async function hkdf(salt, ikm, info, bytes) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8))
}

async function vapidHeader(endpoint) {
  const pub = b64uDec(vapid.publicKey)
  const jwk = { kty: 'EC', crv: 'P-256', d: vapid.privateKey, x: b64uEnc(pub.slice(1, 33)), y: b64uEnc(pub.slice(33, 65)), ext: true }
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const head = b64uEnc(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })))
  const claims = b64uEnc(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: vapid.subject })))
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(`${head}.${claims}`))
  return `vapid t=${head}.${claims}.${b64uEnc(sig)}, k=${vapid.publicKey}`
}

async function encrypt(sub, payload) {
  const uaPublic = b64uDec(sub.keys.p256dh), authSecret = b64uDec(sub.keys.auth)
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey))
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256))
  const ikm = await hkdf(authSecret, ecdh, concat(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32)
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12)
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt'])
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, concat(enc.encode(payload), new Uint8Array([2]))))
  const rs = new Uint8Array([0, 0, 16, 0]) // 4096
  return concat(salt, rs, new Uint8Array([asPublic.length]), asPublic, cipher)
}

async function sendNotification(sub, payload, opts = {}) {
  if (!vapid) throw new Error('VAPID details not set')
  const body = await encrypt(sub, typeof payload === 'string' ? payload : JSON.stringify(payload))
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: { 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(opts.TTL ?? 2419200), Urgency: opts.urgency || 'normal', Authorization: await vapidHeader(sub.endpoint) },
    body,
  })
  if (!r.ok) throw Object.assign(new Error(`Push failed (${r.status})`), { statusCode: r.status, body: await r.text().catch(() => '') })
  return { statusCode: r.status }
}

export default { setVapidDetails, sendNotification }
export { setVapidDetails, sendNotification }
