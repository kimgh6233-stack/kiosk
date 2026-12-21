// v211: 홈 화면 페이지가 바뀌어도 루나 크기와 알약이 일정하게 유지된다.
// 원인: 본체가 page-open(홈 2페이지)·bubble-open(말풍선) 상태에서 알약을 숨겼고,
// 루나 배율(scale)이 상태마다 달라 화면마다 크기가 달라 보였다.
// 고침: 루나 104x120 고정(모든 상태), 알약은 페이지·말풍선과 무관하게 몸 아래에 항상.
// 폴더·설정·입력·키보드 중에는 기존대로 알약을 숨긴다. 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix211) return;
  window.__fix211 = true;
  try { navigator.serviceWorker?.register('sw.js?v=211', { updateViaCache: 'none' }).then(r => r.update && r.update()).catch(() => {}); } catch (e) {}

  const $ = (s) => document.querySelector(s);
  const style = document.createElement('style');
  style.textContent = `
    /* 루나 크기 고정: 페이지·말풍선·폴더·입력 상태와 무관하게 104x120, 배율 1 */
    html body #pet, html body.page-open #pet, html body.bubble-open #pet,
    html body.folder-open #pet, html body.folder-opening #pet,
    html body.show-ask #pet, html body.typing #pet, html body.keyboard-open #pet,
    html body.settings-open #pet, html body.screen-mode #pet {
      width:104px !important; height:120px !important;
      min-width:104px !important; min-height:120px !important;
      max-width:104px !important; max-height:120px !important;
      aspect-ratio:auto !important; scale:1 !important;
      transform-origin:50% 100% !important;
    }
    /* 본체가 매 프레임 넣는 배율·찌그러짐을 모든 상태에서 1로 되돌린다(fix209가 만든 값 사용) */
    html body #hop { transform:var(--dc209-hop-transform, none) !important; scale:1 !important; }
    html body #flip { scale:1 !important; }
    html body #pet img, html body #pet svg, html body #pet canvas {
      width:100% !important; height:100% !important;
      max-width:none !important; max-height:none !important;
      object-fit:contain !important; object-position:50% 100% !important;
      scale:1 !important;
    }
    .dc208-luna { width:104px !important; height:120px !important; object-fit:contain !important; }

    /* 알약: 홈 페이지가 바뀌거나 말풍선이 떠도 몸 아래에 항상 보인다.
       자리는 아래 JS가 루나 몸 중심 아래로 계산해 넣는다. */
    html.dc211-pill #guide-pill {
      display:inline-flex !important; visibility:visible !important;
      opacity:1 !important; pointer-events:auto !important;
      position:fixed !important; z-index:9998 !important;
      left:var(--dc211-pill-left, 50%) !important;
      top:var(--dc211-pill-top, auto) !important;
      transform:none !important; white-space:nowrap !important;
    }
  `;
  document.head.appendChild(style);

  function badge() {
    let b = document.getElementById('ver-badge');
    if (!b) {
      b = document.createElement('div'); b.id = 'ver-badge';
      b.style.cssText = 'position:fixed;top:8px;right:10px;z-index:10005;font-size:11px;opacity:.55;pointer-events:none';
      document.body.appendChild(b);
    }
    if (b.textContent !== ('v' + (window.__DONGCHIMI_VERSION__ || 228))) b.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
    const v = document.getElementById('ver');
    if (v && v.textContent !== ('v' + (window.__DONGCHIMI_VERSION__ || 228))) v.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
  }

  const visible = (el) => {
    if (!el || el.hidden) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const overlap = (a, b) => a.width && b.width && a.left < b.right && a.right > b.left &&
    a.top < b.bottom && a.bottom > b.top;

  function pillShouldShow() {
    if (document.hidden) return false;
    const body = document.body;
    // 폴더·설정·입력·키보드·민감 폴더 중에는 기존대로 숨긴다.
    if (body.classList.contains('folder-open') || body.classList.contains('folder-opening') ||
        body.classList.contains('sensitive-folder') || body.classList.contains('settings-open') ||
        body.classList.contains('show-ask') || body.classList.contains('typing') ||
        body.classList.contains('keyboard-open')) return false;
    if (['#settings', '#onboarding', '#download-sheet'].some((s) => visible($(s)))) return false;
    const folder = $('#folder-overlay');
    if (folder && visible(folder) && visible(folder.querySelector('.folder-panel') || folder)) return false;
    if (document.activeElement && document.activeElement.id === 'ask-input') return false;
    return true;
  }

  function tidy() {
    badge();
    const pet = $('#pet');
    const pill = $('#guide-pill');
    if (!pet || !pill) return;
    if (!pill.textContent.includes('바로가기')) {
      pill.innerHTML = '<span class="pill-dot" aria-hidden="true"></span>바로가기, 텍스트로 말하기';
    }
    const show = pillShouldShow();
    document.documentElement.classList.toggle('dc211-pill', show);
    if (!show) return;

    // 본체가 인라인으로 숨겨 놓은 값을 되돌린다.
    pill.style.setProperty('display', 'inline-flex', 'important');
    pill.style.setProperty('visibility', 'visible', 'important');
    pill.style.setProperty('opacity', '1', 'important');
    pill.style.setProperty('pointer-events', 'auto', 'important');

    // 알약을 루나 몸 중심 바로 아래에 붙이고, 화면·독·검색을 벗어나지 않게 가둔다.
    const pr = pet.getBoundingClientRect();
    const pw = pill.offsetWidth || 168;
    const ph = pill.offsetHeight || 28;
    let left = pr.left + pr.width / 2 - pw / 2;
    left = Math.max(8, Math.min(innerWidth - pw - 8, left));
    let top = pr.bottom + 4;
    const maxTop = innerHeight - ph - 104; // 검색·독 위쪽까지만
    if (top > maxTop) top = Math.max(8, pr.top - ph - 6); // 아래 자리가 없으면 몸 위쪽
    top = Math.max(8, Math.min(innerHeight - ph - 8, top));
    document.documentElement.style.setProperty('--dc211-pill-left', Math.round(left) + 'px');
    document.documentElement.style.setProperty('--dc211-pill-top', Math.round(top) + 'px');

    // 말풍선이 알약을 가리면 말풍선을 위로 비킨다(알약을 숨기지 않는다).
    const bubble = $('#bubble');
    if (bubble && bubble.classList.contains('show') && visible(bubble)) {
      const pillRect = { left, right: left + pw, top, bottom: top + ph, width: pw, height: ph };
      bubble.style.translate = '';
      const b = bubble.getBoundingClientRect();
      if (overlap(b, pillRect)) {
        let dy = Math.floor(pillRect.top - b.bottom - 10);
        if (b.top + dy < 56) dy = Math.max(dy, 56 - b.top);
        bubble.style.translate = dy ? `0px ${dy}px` : '';
      }
    }
  }

  ['pageshow', 'focus', 'resize', 'orientationchange', 'hashchange', 'popstate']
    .forEach((t) => window.addEventListener(t, () => { tidy(); setTimeout(tidy, 120); }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tidy(); });
  document.addEventListener('click', () => setTimeout(tidy, 40), true);
  setInterval(tidy, 150);
  tidy();
})();
