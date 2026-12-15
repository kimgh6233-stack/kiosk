// 동치미 오프라인 껍데기: 새 파일이 있으면 먼저 받고, 인터넷이 없을 때만 저장된 화면을 쓴다.
const CACHE = 'dongchimi-v57';
const SHELL = ['./', './index.html', './app.css?v=57', './app.js?v=57', './commands.js?v=57', './icons.js?v=57', './scan.js?v=57', './mongle-hood.js?v=57', './manifest.webmanifest', './faces3d.js?v=57'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.allSettled(SHELL.map((path) => cache.add(path)))).then(() => self.skipWaiting()).catch(() => {}));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  event.respondWith(
    fetch(event.request)
      .then(async (response) => {
        if (response && response.ok && url.origin === self.location.origin && !url.searchParams.has('t')) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
          return response;
        }
        // 배포가 반쯤 된 상태(404)에서는 저장해 둔 화면으로 대신 연다.
        if (response && !response.ok && url.origin === self.location.origin) {
          const hit = await caches.match(event.request);
          if (hit) return hit;
          if (event.request.mode === 'navigate') {
            const shell = await caches.match('./index.html');
            if (shell) return shell;
          }
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((hit) => hit || (event.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
