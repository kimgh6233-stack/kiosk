/* 인터랙티브 키오스크 · 로비 안내 — 최소 Service Worker
   목적: 크롬이 '앱 설치 / 홈 화면에 추가' 배너를 띄우게 하는 최소 조건(fetch 핸들러) 충족.
   원칙: 항상 네트워크 우선(network-first). 이 키오스크는 자주 고치므로 구버전 캐시에
        갇히면 안 된다. 네트워크가 실패했을 때만 캐시로, 그것도 없으면 짧은 오프라인 응답. */
const VER = '20260101-touch-daepa';
const CACHE = 'kiosk-daepa-' + VER;

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    try { await self.clients.claim(); } catch (err) {}
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;      // 외부(파이어베이스 등)는 손대지 않음

  e.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'no-store' });   // ① 네트워크 먼저
      if (res && res.ok) {
        const c = await caches.open(CACHE);
        c.put(req, res.clone()).catch(() => {});             // 오프라인 대비 복사본만 남김
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req);                   // ② 오프라인일 때만 캐시
      if (hit) return hit;
      if (req.mode === 'navigate') {
        return new Response(
          '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
          '<body style="margin:0;display:grid;place-items:center;height:100vh;font-family:sans-serif;background:#f7f9ff;color:#1a43c8">' +
          '<div style="text-align:center"><h2>인터넷 연결을 확인해 주세요</h2>' +
          '<p>안내 화면을 불러오려면 연결이 필요합니다.</p></div></body>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      }
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});
