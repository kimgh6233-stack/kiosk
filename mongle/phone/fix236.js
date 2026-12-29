// v236: 피클 보고(2026-12-22 밤) 구름이 담당 수정.
// 1) 이름표 기본 화면 안 보임: fix234의 body:not(.screen-mode) 숨김 규칙이
//    fix235 표시 규칙보다 우선순위가 높아 기본 홈에서 숨겨졌다.
//    더 높은 우선순위로 기본·사진 바탕 모두 표시하고, 설정·폴더에서만 숨긴다.
// 2) 이름표 겹침: 왼쪽 위 캘린더 위젯 글자와 겹쳐 오른쪽 위 배지 아래로 옮긴다.
// 3) 알약이 검색·하단 독 가림: 알약 아래쪽이 검색·독 띠(하단 168px)에
//    들어가지 않게 위로 밀어 올리고, 좌우도 화면 안으로 가둔다.
// 4) 렉: 폴더·설정이 열리면 배경 영상을 멈추고 숨겨 전환 중 다시 그리기를 줄인다.
(() => {
  if (window.__fix236) return; window.__fix236 = true;
  const s = document.createElement('style'); s.id = 'dc-fix236';
  s.textContent = `
    html body:not(.settings-open):not(.folder-open) #dc-nameplate{
      display:block !important;visibility:visible !important;opacity:1 !important;
      left:auto !important;right:10px !important;
      top:calc(env(safe-area-inset-top,0px) + 30px) !important}
    html body.settings-open #dc-nameplate,html body.folder-open #dc-nameplate{display:none !important}
    html body.folder-open #bg-video,html body.settings-open #bg-video{visibility:hidden !important}
    html body .folder-panel{animation-duration:140ms !important}
  `;
  document.head.appendChild(s);

  const pill = document.getElementById('guide-pill');
  const bg = document.getElementById('bg-video');
  let lastX = 0, lastY = 0;
  const clampPill = () => {
    if (!pill || document.hidden) return;
    // v248: screen-mode 홈에서는 fix248이 알약 자리를 맡는다 — 여기서 translate를 더하지 않는다
    if (window.__fix248 && window.__fix248.ownsPill && window.__fix248.ownsPill()) {
      if (lastX || lastY) { pill.style.translate = ''; lastX = 0; lastY = 0; }
      return;
    }
    const b = document.body.classList;
    if (b.contains('folder-open') || b.contains('settings-open') ||
        b.contains('typing') || b.contains('show-ask') || b.contains('keyboard-open')) {
      if (lastX || lastY) { pill.style.translate = ''; lastX = 0; lastY = 0; }
      return;
    }
    const r = pill.getBoundingClientRect();
    if (!r.width || !r.height) return;
    // 검색 버튼+하단 독 띠를 비워 둔다. 작은 화면에서는 띠를 줄인다.
    const reserve = innerHeight >= 560 ? 168 : 96;
    const limitBottom = innerHeight - reserve;
    // 지금 밀어 둔 만큼을 되돌린 원래 자리 기준으로 목표 이동량을 구한다.
    // 몸이 위로 올라가면 알약도 원래 몸 아래 자리로 돌아온다.
    const baseBottom = r.bottom - lastY;
    const baseLeft = r.left - lastX, baseRight = r.right - lastX;
    const ny = Math.min(0, Math.round(limitBottom - baseBottom));
    let nx = 0;
    if (baseLeft < 8) nx = Math.round(8 - baseLeft);
    else if (baseRight > innerWidth - 8) nx = Math.round(innerWidth - 8 - baseRight);
    if (Math.abs(nx - lastX) >= 2 || Math.abs(ny - lastY) >= 2 || (!nx && !ny && (lastX || lastY))) {
      pill.style.translate = (nx || ny) ? `${nx}px ${ny}px` : '';
      lastX = nx; lastY = ny;
    }
  };
  setInterval(clampPill, 150);

  // 폴더·설정 전환 중 배경 영상 재생을 멈춰 렉을 줄인다.
  if (bg && window.MutationObserver) {
    let pausedByUs = false;
    const syncBg = () => {
      const b = document.body.classList;
      const busy = b.contains('folder-open') || b.contains('settings-open');
      try {
        if (busy && !bg.paused) { bg.pause(); pausedByUs = true; }
        else if (!busy && pausedByUs && !document.hidden) { pausedByUs = false; bg.play().catch(() => {}); }
      } catch (e) { /* 무시 */ }
    };
    new MutationObserver(syncBg).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
})();
