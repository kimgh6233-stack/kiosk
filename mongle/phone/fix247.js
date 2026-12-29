// v247: 실제 아이폰 화면 녹화(2026-12-29 12:18)에서 확인된 버그 2건만 최소 범위로 고친다.
//  (캐릭터 이미지·비율·BGM·마스터는 건드리지 않는다. 화면 UX 방식도 그대로다.)
//
// 1) 이름표('유결')·상태 칩('● 바로가기, 텍스트로 말하기')이 걷는 동안 몸과 다른 자리에 떨어져 따라오던 문제.
//    원인 A(이름표): fix240이 33ms setInterval로 어긋나게(한 프레임 뒤늦게) 좌표를 읽었고,
//      머리 위 여백도 상자 기준이라 실제 보이는 귀 끝보다 15px가량 떠 있었다.
//    원인 B(칩): fix239의 '화면 아래 가운데 고정' 규칙(html body.screen-mode #stage > #guide-pill.dc238-pill.dc239-pill,
//      선택자 우선순위가 더 높은 !important)이 fix240의 '몸을 따라감' 규칙을 덮어써
//      칩은 늘 화면 아래 가운데에 남고 몸만 다른 곳으로 가면 둘이 떨어졌다(키보드 닫은 뒤 f_06).
//    수정: fix247이 screen-mode 홈에서 이름표와 칩의 자리를 app.js의 #pet과 **같은 rAF 프레임**에서 잰다.
//      app.js tick이 같은 프레임에 #pet transform을 먼저 쓰고(모듈이라 이 파일보다 늦게 로드되지만
//      load 뒤에 고리를 걸어 tick 다음 순서로 돈다), 그 뒤 이 파일이 이어서 읽으므로 지연 0프레임.
//      기존 fix239/fix240/fix238 규칙보다 우선순위가 높은 전용 규칙(.dc247-*)으로 이 파일이 한 곳에서 맡는다.
//
// 2) 키보드가 올라오는 동안 입력창('여기에 써서 말해 주세요')과 빠른 버튼 6종이 화면 맨 위로 튀었다 내려오던 문제(f_04).
//    원인: 아이폰 홈 화면 앱은 키보드 애니메이션 중 innerHeight와 visualViewport.height가 함께 줄어
//      --keyboard-inset=0 → body.keyboard-open이 꺼지는 순간이 있다. 그때 app.css의 screen-mode 기본 규칙
//      (body.screen-mode #ask{top: env(safe-area-inset-top)+52px; bottom:auto})이 입력창을 화면 위로 보내고,
//      app.js placeQuickActions가 그 입력창 위로 빠른 버튼을 올려 함께 튀었다.
//    수정: screen-mode에서 입력창이 열려 있는 동안(show-ask·typing·keyboard-open)은 항상 화면 아래(키보드 위) 기준으로
//      고정한다(bottom: var(--keyboard-inset)+10px — innerHeight가 줄면 그만큼 아래가 이미 키보드 위다).
//      빠른 버튼 줄은 열려 있는 매 rAF마다 입력창 실측 위치 바로 위로 붙여 한 프레임도 어긋나지 않게 한다.
//
// 실제 아이폰 확인 전에는 완료가 아니다.
(() => {
  if (window.__fix247) return;
  window.__fix247 = true;

  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const style = document.createElement('style');
  style.id = 'dc-fix247';
  style.textContent = `
    /* 이름표: 화면 왼쪽 위 (0,0) 기준, 좌표는 --dc247-nx/ny 하나로만 정한다 */
    html body.screen-mode #dc-nameplate.dc247-plate.dc247-plate{
      position: fixed !important; left: 0 !important; top: 0 !important; right: auto !important; bottom: auto !important;
      margin: 0 !important; translate: none !important;
      transform: translate3d(var(--dc247-nx, 8px), var(--dc247-ny, 8px), 0) !important;
      will-change: auto !important;
    }
    /* 상태 칩: 몸 중앙 아래(발밑). 자리는 --dc247-px/py 하나로만 정한다(fix239·fix240 규칙보다 우선) */
    html body.screen-mode #stage > #guide-pill.dc247-pill.dc247-pill.dc247-pill{
      left: 0 !important; top: 0 !important; right: auto !important; bottom: auto !important;
      margin: 0 !important; translate: none !important;
      transform: translate3d(var(--dc247-px, 8px), var(--dc247-py, 100px), 0) !important;
    }
    /* screen-mode에서 입력창이 열려 있으면 키보드 위(화면 아래)에 고정한다. 맨 위(top:52px)로 가지 않는다 */
    html body.screen-mode.show-ask #ask,
    html body.screen-mode.typing #ask,
    html body.screen-mode.keyboard-open #ask{
      top: auto !important;
      bottom: calc(var(--keyboard-inset, 0px) + 10px) !important;
    }
  `;
  document.head.appendChild(style);

  const pet = () => document.getElementById('pet');
  const plate = () => document.getElementById('dc-nameplate');
  const pill = () => document.getElementById('guide-pill');
  const qa = () => document.getElementById('quick-actions');
  const ask = () => document.getElementById('ask');

  // 실제로 보이는 몸(그림 알파: 가로 10.16~90.10%, 세로 9.38~90.83%)의 상자.
  // #hop은 발밑(50% 100%) 기준 scale 0.98 + 기울임·흔들림이 걸려 있어 img의 회전 사각형(AABB)을 쓰면
  // 기울 때마다 중심이 좌우로 흔들린다(실측 ±10px). 그래서 흔들리지 않는 #pet 상자(fix238과 같은 식)로 잰다.
  function bodyBox(pr) {
    const ch = pr.height * 0.98;          // #hop 배율 0.98
    const cw = ch * (384 / 480);
    const cx = pr.left + pr.width / 2;
    const top = pr.bottom - ch;
    const x0 = cx - cw / 2 + cw * 0.1016, x1 = cx - cw / 2 + cw * 0.9010;
    const y0 = top + ch * 0.0938, y1 = top + ch * 0.9083;
    return { left: x0, right: x1, top: y0, bottom: y1, cx };
  }

  // 안전 영역 위쪽(홈 화면 앱 상태 표시줄) — 우측 위 버전 배지가 safe-top+2px에 붙어 있어 거기서 읽는다.
  function topSafe() {
    const bd = document.getElementById('dc-version-badge');
    if (bd) { const r = bd.getBoundingClientRect(); if (r.height > 0) return Math.max(0, Math.round(r.top - 2)); }
    return 0;
  }

  let plateW = 0, plateH = 0, pillW = 0, pillH = 0;
  let lastPlateKey = '', lastPillKey = '', lastQaKey = '';
  const resetCache = () => { plateW = plateH = pillW = pillH = 0; lastPlateKey = lastPillKey = lastQaKey = ''; };
  addEventListener('resize', resetCache);
  addEventListener('orientationchange', resetCache);

  function isHome() {
    const b = document.body.classList;
    const hp = document.body.dataset.homePage;
    return b.contains('screen-mode') && !b.contains('device-frame-on')
      && !b.contains('folder-open') && !b.contains('folder-opening') && !b.contains('settings-open')
      && !b.contains('sensitive-folder') && !b.contains('page-open') && !b.contains('show-ask')
      && !b.contains('typing') && !b.contains('keyboard-open')
      && (!hp || hp === '0');
  }

  function placePlate(pr) {
    const el = plate();
    if (!el) return;
    const b = document.body.classList;
    const on = b.contains('screen-mode') && pr.width > 4 && !b.contains('settings-open') && !b.contains('folder-open');
    if (!on) { el.classList.remove('dc247-plate'); lastPlateKey = ''; return; }
    if (!plateW) { plateW = el.offsetWidth || 46; plateH = el.offsetHeight || 24; }
    const box = bodyBox(pr);
    const vw = innerWidth, vh = innerHeight;
    const minY = topSafe() + 2;
    const x = Math.round(clamp(box.cx - plateW / 2, 8, Math.max(8, vw - 8 - plateW)));
    const y = Math.round(clamp(box.top - plateH - 4, minY, Math.max(minY, vh - 8 - plateH)));
    const key = x + ':' + y;
    el.classList.add('dc247-plate');
    if (key !== lastPlateKey) {
      lastPlateKey = key;
      el.style.setProperty('--dc247-nx', x + 'px');
      el.style.setProperty('--dc247-ny', y + 'px');
    }
  }

  function placePill(pr) {
    const el = pill();
    if (!el) return;
    if (!isHome()) { el.classList.remove('dc247-pill'); lastPillKey = ''; return; }
    if (!pillW) { pillW = el.offsetWidth || 170; pillH = el.offsetHeight || 26; }
    const box = bodyBox(pr);
    const vw = innerWidth, vh = innerHeight;
    let x = Math.round(clamp(box.cx - pillW / 2, 8, Math.max(8, vw - 8 - pillW)));
    let y = Math.round(box.bottom + 4);
    // 검색 버튼(위 81.3%)·독(위 87.34%) 띠는 가리지 않는다(fix238과 같은 안전선)
    const bottomLine = Math.min(vh * 0.813 - 16, vh * 0.8734 - 12);
    const maxY = Math.round(Math.max(8, bottomLine - pillH));
    if (y > maxY) {
      y = maxY;
      const coversX = x < box.right + 6 && x + pillW > box.left - 6;
      const coversY = y < box.bottom && y + pillH > box.top;
      if (coversX && coversY) {
        // 발밑이 좁아 몸을 덮게 될 때: 몸 옆 빈 자리(화면 안으로 당김) → 그래도 안 되면 이름표 위
        const leftX = Math.round(clamp(box.left - 8 - pillW, 8, Math.max(8, vw - 8 - pillW)));
        const rightX = Math.round(clamp(box.right + 8, 8, Math.max(8, vw - 8 - pillW)));
        if (leftX + pillW <= box.left - 6) x = leftX;
        else if (rightX >= box.right + 6) x = rightX;
        // 양옆에도 자리가 없으면(화면 아래 가운데) 안전선에서 멈춘 자리 그대로 몸 아래에 붙여 둔다.
        // 이름표 위로 올리면 머리 위에 두 개가 쌓여 '떨어진' 것처럼 보였다.
      }
    }
    const key = x + ':' + y;
    el.classList.add('dc247-pill');
    if (key !== lastPillKey) {
      lastPillKey = key;
      el.style.setProperty('--dc247-px', x + 'px');
      el.style.setProperty('--dc247-py', y + 'px');
    }
  }

  // 빠른 버튼 6종: 입력창이 열려 있는 동안 매 프레임 입력창 실측 위치 바로 위(8px)에 붙인다.
  // app.js placeQuickActions와 같은 식이되, 키보드 애니메이션 중간 프레임에도 따라오게 매 rAF로 맞춘다.
  function placeQuick() {
    const q = qa(), a = ask();
    if (!q || !a) return;
    const b = document.body.classList;
    if (!q.classList.contains('open') || !(b.contains('show-ask') || b.contains('typing'))) return;
    const ar = a.getBoundingClientRect();
    if (ar.height < 4) return;
    const h = q.offsetHeight || 46;
    const top = Math.max(8, Math.round(ar.top - h - 8));
    const key = top + ':' + h;
    if (key !== lastQaKey) {
      lastQaKey = key;
      q.style.top = top + 'px';
      q.style.bottom = 'auto';
    }
  }

  function syncVersionBadge() {
    try {
      const v = window.__DONGCHIMI_VERSION__;
      const bd = document.getElementById('dc-version-badge');
      if (v && bd && bd.textContent !== 'v' + v) bd.textContent = 'v' + v;
    } catch (e) { /* 무시 */ }
  }

  function step() {
    if (!document.hidden) {
      try {
        const p = pet();
        if (p) {
          const pr = p.getBoundingClientRect();
          if (pr.width > 4) {
            placePlate(pr);
            placePill(pr);
            syncVersionBadge();
          }
        }
        placeQuick();
      } catch (e) { /* 한 프레임 실패해도 다음 프레임에 다시 */ }
    }
    requestAnimationFrame(step);
  }

  // 앱 본체(module app.js)의 tick보다 뒤 순서로 돈다: load가 끝난 뒤 고리를 건다.
  // (tick은 매 프레임 자기를 다시 걸고, 이 고리도 같은 프레임에 이어 돌아 #pet transform을 쓴 직후에 읽는다)
  function start() { resetCache(); requestAnimationFrame(step); }
  if (document.readyState === 'complete') setTimeout(start, 0);
  else addEventListener('load', () => setTimeout(start, 0), { once: true });

  window.__fix247 = { version: 247 };
})();
