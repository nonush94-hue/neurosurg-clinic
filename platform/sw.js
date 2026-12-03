// Offline cache for the app shell and content.
// VERSION is rewritten by tools/build-content.mjs with a hash of the cached files, so every change reaches installed apps.
const VERSION = 'nsp-71b3712360';
const CORE = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest', 'data/content.json',
  'js/app.js', 'js/calc.js', 'js/dom.js', 'js/expr.js', 'js/i18n.js', 'js/pubmed.js', 'js/search.js', 'js/store.js', 'js/trials.js', 'js/validate.js', 'js/stats.js',
];

// cache: 'reload' bypasses the HTTP cache so a new version never stores stale copies.
self.addEventListener('install', (e) => e.waitUntil(
  caches.open(VERSION).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())
));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('nsp-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // PubMed and trials go to the network
  // Content: network first so updates arrive; only a good response replaces the cached copy.
  if (url.pathname.endsWith('/data/content.json')) {
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(VERSION).then((x) => x.put(e.request, c))); return r; }
      return caches.match(e.request).then((m) => m || r);
    }).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
