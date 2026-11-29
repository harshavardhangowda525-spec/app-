/* Kairo push handler — imported into the generated service worker. */
self.addEventListener('push', event => {
  let d = {}
  try { d = event.data ? event.data.json() : {} } catch { d = { title: 'Kairo', body: event.data && event.data.text() } }
  event.waitUntil(self.registration.showNotification(d.title || 'Kairo', {
    body: d.body || '', tag: d.tag, renotify: true, icon: '/icon-192.png', badge: '/favicon-48.png',
    actions: (d.actions || []).slice(0, 2), data: { url: d.url || '/', uid: d.uid, qid: d.qid, sig: d.sig },
    vibrate: [30, 60, 30],
  }))
})
self.addEventListener('notificationclick', event => {
  const n = event.notification, data = n.data || {}
  n.close()
  if (event.action === 'snooze') {
    event.waitUntil(fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'snooze', uid: data.uid, id: data.qid, sig: data.sig }) }).catch(() => {}))
    return
  }
  let url = data.url || '/'
  if (event.action && event.action !== 'open') url += (url.includes('?') ? '&' : '?') + 'act=' + encodeURIComponent(event.action)
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const c of all) { if ('focus' in c) { await c.focus(); c.postMessage({ type: 'kairo-open', url }); return } }
    await self.clients.openWindow(url)
  })())
})
