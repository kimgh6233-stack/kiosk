// 동치미 오프라인 껍데기: 새 파일이 있으면 먼저 받고, 인터넷이 없을 때만 저장된 화면을 쓴다.
// v147: 렉 수정. 대표 로고는 동치미 캐릭터 유지. 버전 붙은 파일은 캐시에서 바로 꺼낸다. 아이폰 홈 화면 아이콘은 SVG를 못 써서
// 남색 바탕 '동' 글자로 떨어지므로 동치미 캐릭터 PNG를 여기서 만들어 내준다.
importScripts('./icon-dongchimi-data.js?v=147');
function dongchimiIconResponse(size) {
  const b64 = size === 512 ? DONGCHIMI_ICON_512_B64 : DONGCHIMI_ICON_180_B64;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' } });
}
const CACHE = 'dongchimi-v147';
const SHELL = ['./', './index.html', './app.css?v=147', './app.js?v=147', './commands.js?v=147', './icons.js?v=97', './scan.js?v=97', './manifest.webmanifest?v=147', './icon-dongchimi-data.js?v=147', './faces3d.js?v=147'];

self.addEventListener('install', (event) => {
  // 설치 때 HTTP 캐시에 남은 옛 index/app.js를 새 캐시에 넣지 않게 reload로 받는다.
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.allSettled([...SHELL.map((path) => cache.add(new Request(path, { cache: 'reload' }))), cache.put('./icon-dongchimi-180.png?v=147', dongchimiIconResponse(180)), cache.put('./icon-dongchimi-512.png?v=147', dongchimiIconResponse(512))])).then(() => self.skipWaiting()).catch(() => {}));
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
  if (url.pathname.endsWith('/icon-dongchimi-180.png')) { event.respondWith(dongchimiIconResponse(180)); return; }
  if (url.pathname.endsWith('/icon-dongchimi-512.png')) { event.respondWith(dongchimiIconResponse(512)); return; }
  const isDoc = event.request.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/');
  // v147: 버전이 붙은 파일(app.js·commands.js·faces3d.js·app.css 등)은 내용이 고정이라
  // 매번 네트워크로 다시 받지 않고 저장된 것을 바로 쓴다. 예전에는 열 때마다
  // 큰 파일을 전부 다시 받아 시작과 움직임이 끊겼다. 문서는 아래에서 항상 새로 확인한다.
  const ver = url.searchParams.get('v');
  if (!isDoc && url.origin === self.location.origin && (ver === '147' || ver === '97')
      && !url.searchParams.has('t') && !url.searchParams.has('check')) {
    event.respondWith(caches.match(event.request).then((hit) => hit || fetch(event.request).then((response) => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy)).catch(() => {});
      }
      return response;
    })));
    return;
  }
  event.respondWith(
    // 문서(index)는 HTTP 캐시를 거치지 않는다. 옛 index가 오면 옛 코드가 마이크를 켠다.
    fetch(event.request, isDoc ? { cache: 'no-store' } : undefined)
      .then(async (response) => {
        // 옛 버전 파일과 명령 주소(?cmd=·?visit=)는 새 캐시에 넣지 않는다.
        // 넣어 두면 오프라인에서 옛 코드가 되살아나거나 명령이 다시 실행될 수 있다.
        const fileVer = url.searchParams.get('v');
        if (response && response.ok && url.origin === self.location.origin
            && (!fileVer || ['97','147'].includes(fileVer))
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
