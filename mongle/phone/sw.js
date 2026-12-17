// 동치미 오프라인 껍데기: 새 파일이 있으면 먼저 받고, 인터넷이 없을 때만 저장된 화면을 쓴다.
const CACHE = 'dongchimi-v117';
const SHELL = ['./', './index.html', './app.css?v=117', './app.js?v=117', './commands.js?v=97', './icons.js?v=97', './scan.js?v=97', './mongle-hood.js?v=97', './manifest.webmanifest', './faces3d.js?v=117'];

self.addEventListener('install', (event) => {
  // 설치 때 HTTP 캐시에 남은 옛 index/app.js를 새 캐시에 넣지 않게 reload로 받는다.
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.allSettled(SHELL.map((path) => cache.add(new Request(path, { cache: 'reload' }))))).then(() => self.skipWaiting()).catch(() => {}));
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
  const isDoc = event.request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/');
  event.respondWith(
    // 문서(index)는 HTTP 캐시를 거치지 않는다. 옛 index가 오면 옛 코드가 마이크를 켠다.
    fetch(event.request, isDoc ? { cache: 'no-store' } : undefined)
      .then(async (response) => {
        // 옛 버전 파일과 명령 주소(?cmd=·?visit=)는 새 캐시에 넣지 않는다.
        // 넣어 두면 오프라인에서 옛 코드가 되살아나거나 명령이 다시 실행될 수 있다.
        const fileVer = url.searchParams.get('v');
        if (response && response.ok && url.origin === self.location.origin
            && (!fileVer || ['97','104','111','112','113','114','115','116','117'].includes(fileVer))
            && !url.searchParams.has('t') && !url.searchParams.has('check') && !url.searchParams.has('u')
            && !url.searchParams.has('cmd') && !url.searchParams.has('visit')) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
          return response;
        }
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
