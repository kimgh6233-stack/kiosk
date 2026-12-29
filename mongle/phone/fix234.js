// v234: 아이폰 동치미 무파 실패 묶음 수정.
// 이름표 표시, 말풍선 폴더 아이콘 가림 축소, 입력 카드 축소, 렉 완화, 무파 명칭 통일.
// 두 번 터치 듣기와 제작 목소리 한 목소리는 기존 app.js 경로를 그대로 쓴다(기기 기계음 추가 없음).
(() => {
  if (window.__fix234) return;
  window.__fix234 = true;

  const style = document.createElement('style');
  style.id = 'dc-fix234';
  style.textContent = `
    /* 이름표: 사진 바탕(screen-mode)에서도 상단 이름이 보이게 한다 */
    #dc-nameplate{position:fixed;left:14px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:2147482999;
      padding:4px 10px;border-radius:999px;background:rgba(10,18,14,.62);color:#fbf8f1;
      font:700 12.5px/1.3 system-ui,sans-serif;letter-spacing:-.01em;pointer-events:none;
      text-shadow:0 1px 2px rgba(0,0,0,.6)}
    body.settings-open #dc-nameplate,body.folder-open #dc-nameplate{display:none !important}
    body:not(.screen-mode) #dc-nameplate{display:none !important}
    /* 입력 카드: 화면 폭 98~99%에서 작은 카드로 */
    html body #ask{left:50% !important;right:auto !important;width:min(340px,calc(100vw - 48px)) !important;
      transform:translate(-50%,12px);gap:6px !important}
    html body.show-ask #ask,html body.typing #ask{transform:translate(-50%,0) !important}
    html body #ask-input{height:46px !important;padding:0 14px !important;font-size:16px !important}
    html body #ask-close{height:46px !important;padding:0 10px !important;font-size:14px !important;white-space:nowrap !important;flex:none !important}
    html body #mic{width:46px !important;height:46px !important}
    html body #quick-actions{left:50% !important;right:auto !important;width:min(340px,calc(100vw - 48px)) !important;
      transform:translateX(-50%)}
    /* 말풍선: 작게, 폴더 아이콘을 덜 가리게. 버튼만 터치 받는다 */
    html body #bubble,html body #bubble.hint,html body #bubble.long{
      max-width:min(168px,calc(100vw - 110px)) !important;padding:6px 9px 7px !important;
      translate:var(--dc-dodge-x,0px) var(--dc-dodge-y,0px)}
    html body #bubble.has-actions{max-width:min(196px,calc(100vw - 72px)) !important}
    html body #bubble.has-field{max-width:min(260px,calc(100vw - 48px)) !important}
    html body #bubble-text{font-size:12.5px !important;line-height:1.35 !important}
    /* 렉 완화: 무거운 그림자 필터와 합성 힌트 제거 */
    #hop img.mongle-img{filter:contrast(1.04) saturate(1.08) !important}
    #bubble,#guide-pill,#pet,#flip,#hop{will-change:auto !important}
    #hop::after{opacity:.55 !important}
  `;
  document.head.appendChild(style);

  // 이름표 요소 (기존 상단 라벨과 동기화)
  // v246 전수점검: index.html에 이미 있는 이름표를 재사용한다(중복 요소가 겹침 원인).
  let plate = document.getElementById('dc-nameplate');
  if (!plate) { plate = document.createElement('div'); plate.id = 'dc-nameplate'; document.body.appendChild(plate); }
  plate.setAttribute('aria-hidden', 'true');
  const syncPlate = () => {
    const label = document.getElementById('pet-name-label');
    const text = (label && label.textContent.trim()) || '유결';
    if (plate.textContent !== text) plate.textContent = text;
  };
  syncPlate();
  const labelEl = document.getElementById('pet-name-label');
  if (labelEl && window.MutationObserver) {
    new MutationObserver(syncPlate).observe(labelEl, { childList: true, characterData: true, subtree: true });
  }

  // v237: 듣기 상태 문구의 옛 이름(루나)을 유결로 통일(무파 → 유결)
  const listen = document.getElementById('listen-state');
  const fixListen = () => {}; // v246: 들린 말 재작성은 명령 이중 실행 원인이라 제거
  fixListen();
  if (listen && window.MutationObserver) {
    new MutationObserver(fixListen).observe(listen, { childList: true, characterData: true, subtree: true });
  }

  // 말풍선이 기본 폴더·앱 아이콘을 크게 가리면 가장 가까운 빈 쪽으로 살짝 비킨다.
  // app.js 위치 계산(transform)은 건드리지 않고 CSS translate만 더한다. 700ms 간격이라 렉 부담이 작다.
  const bubble = document.getElementById('bubble');
  const dodge = () => {
    // v248: screen-mode에서는 말풍선 자리를 fix248이 맡으므로 translate 보정을 하지 않는다
    if (window.__fix248 && document.body.classList.contains('screen-mode')) {
      if (bubble && (bubble.style.getPropertyValue('--dc-dodge-x') || bubble.style.getPropertyValue('--dc-dodge-y'))) {
        bubble.style.setProperty('--dc-dodge-x', '0px'); bubble.style.setProperty('--dc-dodge-y', '0px');
      }
      return;
    }
    if (!bubble || !bubble.classList.contains('show')) {
      bubble && bubble.style.setProperty('--dc-dodge-x', '0px');
      bubble && bubble.style.setProperty('--dc-dodge-y', '0px');
      return;
    }
    const br = bubble.getBoundingClientRect();
    if (!br.width) return;
    let worst = null, worstArea = 0;
    document.querySelectorAll('#default-home button').forEach((btn) => {
      const r = btn.getBoundingClientRect();
      if (!r.width) return;
      const ox = Math.min(br.right, r.right) - Math.max(br.left, r.left);
      const oy = Math.min(br.bottom, r.bottom) - Math.max(br.top, r.top);
      if (ox > 0 && oy > 0 && ox * oy > worstArea) { worstArea = ox * oy; worst = { r, ox, oy }; }
    });
    if (!worst || worstArea < br.width * br.height * 0.18) {
      bubble.style.setProperty('--dc-dodge-x', '0px');
      bubble.style.setProperty('--dc-dodge-y', '0px');
      return;
    }
    // 겹친 아이콘 반대쪽으로, 화면 밖으로 나가지 않는 만큼만 이동
    const dx = br.left + br.width / 2 < worst.r.left + worst.r.width / 2 ? -Math.min(worst.ox + 6, 64) : Math.min(worst.ox + 6, 64);
    const dy = br.top > 140 ? -Math.min(worst.oy + 6, 56) : Math.min(worst.oy + 6, 56);
    const nx = Math.max(8 - br.left, Math.min(dx, innerWidth - 8 - br.right));
    const ny = Math.max(8 - br.top, Math.min(dy, innerHeight - 8 - br.bottom));
    bubble.style.setProperty('--dc-dodge-x', Math.round(nx) + 'px');
    bubble.style.setProperty('--dc-dodge-y', Math.round(ny) + 'px');
  };
  setInterval(dodge, 700);

  // 렉 완화: 화면이 숨으면 배경 영상 정지, 보이면 재개
  const bg = document.getElementById('bg-video');
  if (bg) {
    bg.playbackRate = 0.75;
    document.addEventListener('visibilitychange', () => {
      try { document.hidden ? bg.pause() : bg.play().catch(() => {}); } catch (e) { /* 무시 */ }
    });
  }
})();
