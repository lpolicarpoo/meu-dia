// Meu Dia — service worker: mostra os lembretes e guarda o app para abrir sem internet.
const CACHE = 'meudia-1';
const SHELL = ['./', 'app.js', 'vendor/supabase.js', 'vendor/fonts/fonts.css', 'vendor/fonts/fraunces.woff2', 'vendor/fonts/nunito-sans.woff2', 'icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {})); });
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('meudia-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
// sempre tenta a internet primeiro; a cópia guardada só entra quando não há conexão. Dados da conta nunca passam por aqui.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const key = e.request.mode === 'navigate' && !/\.html$/.test(u.pathname) ? './' : u.origin + u.pathname;
    try {
      const r = await fetch(e.request);
      if (r.ok) c.put(key, r.clone()).catch(() => {});
      return r;
    } catch (err) {
      const hit = await c.match(key);
      if (hit) return hit;
      throw err;
    }
  })());
});
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Meu Dia', {
    body: d.body || '', tag: d.tag || 'meudia', icon: 'icon-192.png', badge: 'icon-192.png',
    data: { url: d.url || './' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  let url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  if (!url.startsWith(self.registration.scope)) url = self.registration.scope;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if (c.url.startsWith(self.registration.scope)) { await c.focus(); return c.navigate(url); } }
    return self.clients.openWindow(url);
  })());
});
