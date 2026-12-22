/* 枕梦的舞萌收藏品查询网站 - service worker (PWA offline shell + lazily cached images) */
const VERSION = '20261222-21';
const SHELL_CACHE = 'zm-shell-' + VERSION;
const RUNTIME_CACHE = 'zm-runtime-' + VERSION;
const CORE = [
  './', './index.html',
  './styles.css?v=' + VERSION,
  './app.js?v=' + VERSION,
  './data/collections.js?v=' + VERSION,
  './data/music.js?v=' + VERSION,
  './data/extras.js?v=' + VERSION,
  './data/chart_density.js?v=' + VERSION,
  './data/chart_notes.bin',
  './assets/chart/tap.png',
  './assets/chart/hold.png',
  './assets/chart/slide.png',
  './assets/chart/touch.png',
  './assets/chart/break.png',
  './assets/chart/answer.wav',
  './assets/chart/tap.wav',
  './assets/chart/slide.wav',
  './assets/chart/touch.wav',
  './assets/chart/break.wav',
  './assets/chart/ex.wav',
  './assets/chart/cheer.wav',
  './assets/chart/break_slide.wav',
  './assets/chart/break_slide_cheer.wav',
  './assets/chart/touch_hold.wav',
  './assets/chart/hca-browser.js',
  './assets/chart/hca_wasm_bg.wasm',
  './assets/chart/lxns-engine.js',
  './assets/chart/sensor.webp',
  './manifest.webmanifest',
  './favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== SHELL_CACHE && k !== RUNTIME_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(SHELL_CACHE).then((cache) => cache.put('./index.html', copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html').then((hit) => hit || caches.match('./')))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});

function notify(message) {
  return self.clients.matchAll().then((clients) => { clients.forEach((c) => c.postMessage(message)); });
}

async function cacheAllOffline() {
  try {
    const res = await fetch('./offline-assets.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('offline-assets.json ' + res.status);
    const data = await res.json();
    const cache = await caches.open(RUNTIME_CACHE);
    const total = data.urls.length;
    let done = 0, failed = 0, skipped = 0;
    await notify({ type: 'offline-progress', done: 0, total, failed: 0 });
    for (const rel of data.urls) {
      const abs = new URL(rel, self.location.href).href;
      try {
        if (await cache.match(abs)) { skipped++; done++; continue; }
        const r = await fetch(abs, { cache: 'no-store' });
        if (!r.ok) throw new Error(String(r.status));
        await cache.put(abs, r);
      } catch (e) { failed++; }
      done++;
      if (done % 4 === 0 || done === total) await notify({ type: 'offline-progress', done, total, failed });
    }
    await notify({ type: 'offline-done', done, total, failed, skipped });
  } catch (e) {
    await notify({ type: 'offline-error', message: String(e && e.message || e) });
  }
}

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'CACHE_ALL') event.waitUntil(cacheAllOffline());
});
