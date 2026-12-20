/* 윤명상 국어학원 모고 어휘 500 — Service Worker (GitHub Pages PWA)
   · 앱 껍데기(HTML · manifest · 아이콘)만 캐시한다.
   · Apps Script API(script.google.com / script.googleusercontent.com) 요청은 절대 캐시하지 않는다(network-only).
   · 새 버전을 올릴 때는 CACHE_NAME 의 버전을 올린다 → 설치 즉시 skipWaiting + clients.claim. */
const CACHE_NAME = 'yms-vocab-500-v4';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon-32.png?v=4',
  './icon-64.png?v=4',
  './icon-180.png?v=4',
  './icon-192.png?v=4',
  './icon-512.png?v=4'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : null))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;                    // POST(Apps Script API)는 그대로 통과(캐시 안 함)
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;     // 외부(Apps Script) 요청은 network-only

  // 같은 출처의 앱 껍데기: 캐시 우선(빠른 실행 · 오프라인 내성) + 백그라운드에서 최신본으로 갱신
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => cached || caches.match('./index.html'));
      return cached || network;
    })
  );
});
