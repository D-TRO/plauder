// Erst Netz, sonst Zwischenspeicher: So kommen neue Versionen sofort an, und Üben geht auch offline.
const LAGER = 'plauder-8';
const OHR = 'plauder-ohr-1';   // eigene Spracherkennung, 40 MB: nur einmal laden, bleibt bei Updates erhalten
const STIMME = 'plauder-stimme-1', FREMD = 'phonon-tts-v1'; // natürliche Stimme: Programm und Modell, ebenfalls nur einmal laden
const DATEIEN = ['./', 'index.html', 'style.css', 'content.js', 'claude.js', 'voice.js', 'wesen.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'font/inter-latin-wght-normal.woff2'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(LAGER).then((c) => c.addAll(DATEIEN.map((x) => new Request(x, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => ![LAGER, OHR, STIMME, FREMD].includes(x)).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !(u.origin === location.origin)) return;
  const fest = u.pathname.includes('/ohr/') ? OHR : u.pathname.includes('/stimme/') ? STIMME : '';
  if (fest) {
    e.respondWith(caches.open(fest).then(async (c) => { const da = await c.match(u.pathname); if (da) return da; const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(u.pathname, r.clone()).catch(() => {})); return r; }));
    return;
  }
  if (u.pathname.endsWith('/version.json')) return; // immer frisch vom Server
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const k = r.clone(); caches.open(LAGER).then((c) => c.put(e.request, k)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || Response.error())));
});
