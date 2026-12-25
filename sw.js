// Service worker sederhana: selalu ambil dari jaringan, cadangan dari cache bila offline.
// Permintaan ke server Apps Script (POST) tidak pernah disentuh atau disimpan.
const CACHE = 'ras-v1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'index.html', 'css/style.css', 'js/config.js', 'js/app.js', 'js/pratinjau.js', 'js/mulai.js', 'img/logo-sekolah.png']).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => { if (res.ok) { const salinan = res.clone(); caches.open(CACHE).then(c => c.put(r, salinan)); } return res; }).catch(() => caches.match(r)));
});
