// Permite instalar la web y abrirla sin conexión: siempre intenta la red primero y guarda la última lista.
const CACHE = 'convocatorias-3', BASE = ['/', '/config.js', '/icono-192.png', '/datos/lista.json', '/datos/enlaces.json'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/config.js', '/icono-192.png'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const portada = e.request.mode === 'navigate' && u.pathname === '/';
  if (!portada && !BASE.includes(u.pathname)) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(u.pathname, copia))); } return r; }).catch(() => caches.match(u.pathname).then((r) => r || Response.error())));
});
