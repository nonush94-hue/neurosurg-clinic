// Offline cache for the app shell and content. Bump VERSION whenever a cached file changes.
const VERSION = 'nsp-v1';
const CORE = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest', 'data/content.json',
  'js/app.js', 'js/calc.js', 'js/dom.js', 'js/expr.js', 'js/i18n.js', 'js/pubmed.js', 'js/search.js', 'js/store.js', 'js/trials.js', 'js/validate.js', 'js/stats.js',
];

self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('nsp-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // PubMed and trials go to the network
  // Content: network first so updates arrive, cache as fallback. Shell: cache first.
  if (url.pathname.endsWith('/data/content.json')) {
    e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(VERSION).then((x) => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request)));
});
