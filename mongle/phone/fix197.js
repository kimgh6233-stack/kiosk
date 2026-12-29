// v197: 폴더 열면 루나·알약·말풍선 숨기기, 말풍선이 알약·검색·독을 가리지 않게,
// 이동은 걷는 속도로 부드럽게(순간이동 금지), 형태 유지 8방향. v196 설명은 그대로 둔다.
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js?v=197', { updateViaCache: 'none' })
        .then((reg) => reg.update && reg.update()).catch(() => {});
    }
  } catch (e) {}

  const style = document.createElement('style');
  style.textContent = `
    #pet{aspect-ratio:1/1 !important}
    #hop img.mongle-img,#hop svg.mongle,#hop img{object-fit:contain !important;width:100% !important;height:100% !important}
    #flip{transition:transform 180ms ease-out !important;transform-origin:50% 100% !important}
    #pet[data-view="sideLeft"] #flip{transform:scaleX(-1) !important}
    #pet[data-view="sideRight"] #flip,#pet[data-view="back"] #flip,
    #pet[data-view="front"] #flip,#pet[data-view="front_left_45"] #flip,
    #pet[data-view="front_right_45"] #flip,#pet[data-view="back_left_45"] #flip,
    #pet[data-view="back_right_45"] #flip{transform:none !important}
    /* 걷는 속도: 위치가 바뀌어도 순간이동하지 않고 부드럽게 따라간다. 드래그 중에는 즉시 따라온다. */
    body:not(.dc197-dragging) #pet{transition:left 520ms linear,top 520ms linear,opacity 180ms ease !important}
    body.dc197-dragging #pet{transition:opacity 180ms ease !important}
    /* 폴더를 열면 루나·알약·말풍선·빠른 기능을 숨긴다(가장자리에 남아 가리지 않게) */
    html.dc197-folder-open #pet,html.dc197-folder-open #guide-pill,
    html.dc197-folder-open #bubble,html.dc197-folder-open #quick-actions{
      opacity:0 !important;visibility:hidden !important;pointer-events:none !important}
    #bubble{max-width:min(220px,calc(100vw - 28px)) !important}
  `;
  document.head.appendChild(style);

  function badge() {
    let b = document.getElementById('ver-badge') || document.getElementById('dongchimi-ver');
    if (!b) {
      b = document.createElement('div');
      b.id = 'ver-badge';
      b.style.cssText = 'position:fixed;top:8px;right:10px;z-index:9999;font-size:11px;opacity:.55;pointer-events:none';
      document.body.appendChild(b);
    }
    b.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
    const v = document.getElementById('ver');
    if (v) v.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
  }

  function folderOpen() {
    const ov = $('#folder-overlay');
    return document.body.classList.contains('folder-open') ||
      (ov && !ov.hidden && getComputedStyle(ov).display !== 'none' && getComputedStyle(ov).visibility !== 'hidden');
  }

  const overlap = (a, b) => a.width && b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  };

  function tidy() {
    if (document.hidden) return;
    badge();
    const open = folderOpen();
    document.documentElement.classList.toggle('dc197-folder-open', open);
    if (open) return;

    const bubble = (window.__fix248 && document.body.classList.contains('screen-mode')) ? null : $('#bubble');   // v248: 화면 모드 말풍선 자리는 fix248이 맡는다
    if (!bubble || !bubble.classList.contains('show') || !visible(bubble)) return;
    bubble.style.translate = '';
    const b = bubble.getBoundingClientRect();
    const obstacles = [
      $('#guide-pill'), $('#ask'), $('#quick-actions'), $('#daepa-a11y-btn'), $('#daepa-caption'),
      ...$$('[data-quick-search], .dock, #dock, .side-dock, .layout-cell.dock-cell, [aria-label="검색"]')
    ].filter(visible);
    let dy = 0;
    for (const el of obstacles) {
      const r = el.getBoundingClientRect();
      if (overlap(b, r)) dy = Math.min(dy, Math.floor(r.top - b.bottom - 10));
    }
    // 위로 올려도 화면 밖이면, 가리는 요소 위쪽 끝까지만 올리고 옆으로 비킨다.
    let dx = 0;
    if (dy && b.top + dy < 8) {
      dy = Math.max(dy, 8 - b.top);
      dx = b.left + b.width / 2 < innerWidth / 2 ? 28 : -28;
    }
    bubble.style.translate = (dx || dy) ? `${dx}px ${dy}px` : '';
  }

  // 드래그 중에는 이동 전환을 꺼서 손가락을 즉시 따라오게 한다.
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('#pet')) document.body.classList.add('dc197-dragging');
  }, true);
  ['pointerup', 'pointercancel'].forEach((t) =>
    document.addEventListener(t, () => document.body.classList.remove('dc197-dragging'), true));

  setInterval(tidy, 200);
  document.addEventListener('click', () => setTimeout(tidy, 50), true);
  tidy();
})();
