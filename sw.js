/* 舒壓玩具大集合 service worker v0.6.2 (CANDIDATE, local only)
   install: shell only. Keyboard WebP textures warm up on idle message
   from the page (or runtime-cache on first keyboard open).
   og-cover.png is for social crawlers, never precached. */
const CACHE = 'stress-toys-v0.6.2';
const SHELL = ['./index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const KEYBOARD = ['./panorama.webp', './foliage-alpha.webp', './foliage-dark.webp',
  './foliage-fern.webp', './foliage-tree.webp', './pbt-texture.webp'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(
    ks.filter(k => k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (!e.data || e.data.type !== 'precache-keyboard') return;
  e.waitUntil(caches.open(CACHE).then(async c => {
    for (const u of KEYBOARD) {
      if (!(await c.match(u))) { try { await c.add(u); } catch (_) {} }
    }
  }));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // Three.js CDN: browser HTTP cache (immutable)
  if (e.request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/')) {
    e.respondWith(fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put('./index.html', copy));
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    const copy = r.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return r;
  })));
});
