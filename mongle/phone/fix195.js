// v195: v194가 캐시에 막혀 안 보이던 문제와 겹침을 더 강하게 잡는다.
// 같은 고정 링크를 열면 최신본인지 눈으로 확인할 수 있게 v195 표시를 작게 둔다.
(() => {
  const $ = (s) => document.querySelector(s);

  // 서비스워커를 HTTP 캐시 없이 다시 확인해 옛 워커가 옛 화면을 붙잡지 않게 한다.
  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js?v=195', { updateViaCache: 'none' })
        .then((reg) => reg.update && reg.update()).catch(() => {});
    }
  } catch (e) { /* 실패해도 화면은 계속 쓴다 */ }

  const style = document.createElement('style');
  style.textContent = `
    #dongchimi-ver{position:fixed;right:8px;top:calc(env(safe-area-inset-top) + 6px);z-index:90;
      font:700 10px/1 system-ui,sans-serif;color:rgba(255,255,255,.75);background:rgba(0,0,0,.28);
      padding:3px 6px;border-radius:999px;pointer-events:none}
    /* 형태 유지: 어떤 방향에서도 눌리거나 늘어나지 않는다 */
    #pet{aspect-ratio:1/1 !important}
    #hop img.mongle-img,#hop svg.mongle{object-fit:contain !important;width:100% !important;height:100% !important}
    #flip{transition:transform 160ms ease-out !important;transform-origin:50% 100% !important}
    #flip.left{transform:scaleX(-1) !important}
    #flip:not(.left){transform:none !important}
    /* 알약은 폴더·설정 때만 숨기고 평소에는 항상 보인다 */
    #guide-pill{display:inline-flex !important;opacity:1 !important;visibility:visible !important;z-index:58 !important;pointer-events:auto !important;white-space:nowrap !important}
    body.folder-open #guide-pill,body.settings-open #guide-pill{display:none !important}
    /* 폴더를 열면 말풍선은 숨기고 캐릭터는 작아져 가장자리로 비킨다 */
    body.folder-open #bubble{opacity:0 !important;visibility:hidden !important;pointer-events:none !important}
    body.folder-open #pet{opacity:.5 !important;pointer-events:none !important;transform:translate(-36vw,32vh) scale(.6) !important;transform-origin:50% 100% !important}
    #bubble{max-width:min(220px,calc(100vw - 28px)) !important;z-index:57 !important}
  `;
  document.head.appendChild(style);

  const badge = document.createElement('div');
  badge.id = 'dongchimi-ver';
  badge.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
  document.body.appendChild(badge);

  const overlap = (a, b) => a.width && b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

  function tidy() {
    if (document.hidden) return;
    const pet = $('#pet'), pill = $('#guide-pill'), bubble = $('#bubble');
    const folderOpen = document.body.classList.contains('folder-open');

    if (pill && !folderOpen) {
      if (!/바로가기/.test(pill.textContent)) pill.textContent = '바로가기, 텍스트로 말하기';
      const r = pill.getBoundingClientRect();
      if (!r.width || r.bottom > innerHeight + 4 || r.top < 0 || r.left < 0 || r.right > innerWidth + 4) {
        pill.style.position = 'fixed';
        pill.style.left = '50%'; pill.style.right = 'auto'; pill.style.top = 'auto';
        pill.style.bottom = 'calc(env(safe-area-inset-bottom) + 14px)';
        pill.style.translate = '-50% 0';
      }
    }

    if (bubble && bubble.classList.contains('show') && !folderOpen) {
      bubble.style.translate = '';
      const b = bubble.getBoundingClientRect();
      let dy = 0, dx = 0;
      for (const el of [pet, pill, $('#ask'), $('#quick-actions')]) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (overlap(b, r)) dy = Math.min(dy, Math.floor(r.top - b.bottom - 10));
      }
      if (dy && b.top + dy < 8) {
        dy = Math.max(dy, 8 - b.top);
        dx = b.left + b.width / 2 < innerWidth / 2 ? 24 : -24;
      }
      bubble.style.translate = (dx || dy) ? `${dx}px ${dy}px` : '';
    }
  }
  setInterval(tidy, 300);
  document.addEventListener('click', () => setTimeout(tidy, 60), true);
  tidy();
})();
