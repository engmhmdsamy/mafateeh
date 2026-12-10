/* مفاتيح — service worker: يخلي التطبيق يشتغل من غير إنترنت */
const CACHE = 'mafateeh-v11';
const ASSETS = [
  './', './index.html', './app.css', './manifest.webmanifest',
  './js/native.js', './js/store.js', './js/ui.js', './js/screens.js', './js/main.js',
  './fonts/cairo-400.woff2', './fonts/cairo-600.woff2', './fonts/cairo-800.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* الشبكة أولاً (عشان أي تحديث يظهر فوراً)، ولو مفيش نت نرجع للنسخة المحفوظة */
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html')))
  );
});
