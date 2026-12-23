/* Hors connexion : la version en ligne d'abord, la copie gardée si Internet manque. */
const NOM = 'sysml-studio-1', FICHIERS = ['./', 'moteur.js', 'ia.js', 'app.js', 'archivo.woff2', 'icone.svg', 'manifest.webmanifest', 'icone-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NOM).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('sysml-studio-') && n !== NOM).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.search) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(NOM).then(k => k.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreVary: true }).then(r => r || Response.error())));
});
