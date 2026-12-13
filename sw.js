// Aidat Takip Pro - service worker
// Sürüm değiştirince eski önbellek silinir (yalnızca 'aidat-' ile başlayanlar; yönetici uygulamasının önbelleğine dokunmaz). Uygulamayı güncellediğinizde v numarasını artırın.
const CACHE = 'aidat-v6';
const FILES = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('aidat-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Google Apps Script (veri senkronu) ve diğer dış istekler: hiç dokunma, doğrudan ağdan gitsin
  if (url.origin !== location.origin) return;

  // Sayfa açılışı: önce ağ (güncel sürüm), internet yoksa önbellek
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Diğer dosyalar (ikon, manifest): önce önbellek
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
      return res;
    }))
  );
});
