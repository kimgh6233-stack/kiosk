// v194 보완: 영상에서 본 문제 수정.
// 형태 유지하며 8방향 전환, 말풍선이 캐릭터·알약을 가리지 않게,
// 알약 항상 보이게(폴더 열면 숨기기), 폴더 열면 캐릭터 비키기, 이동 자연스럽게.
(() => {
  const $ = (s) => document.querySelector(s);
  const style = document.createElement('style');
  style.textContent = `
    /* 형태 유지: 정사각 틀 + 비율 그대로. 옆·뒷모습에서 찌그러지지 않게 */
    #pet { aspect-ratio: 1 / 1 !important; }
    #hop img.mongle-img, #hop svg.mongle {
      object-fit: contain !important;
      width: 100% !important; height: 100% !important;
    }
    /* 방향 전환은 좌우 뒤집기만, 눌러 찌그러뜨리는 변형 금지 */
    #flip { transition: transform 160ms ease-out !important; transform-origin: 50% 100% !important; }
    #flip.left { transform: scaleX(-1) !important; }
    #flip:not(.left) { transform: none !important; }
    /* 이동 자연스럽게: 위치 변화를 짧게 부드럽게 */
    #pet { transition: left 180ms ease-out, top 180ms ease-out, opacity 180ms ease-out !important; }
    body.dragging-pet #pet, #pet:active { transition: opacity 180ms ease-out !important; }
    /* 알약 항상 보이게 */
    #guide-pill {
      display: inline-flex !important; align-items: center; gap: 6px;
      opacity: 1 !important; visibility: visible !important;
      z-index: 58 !important; pointer-events: auto !important;
      white-space: nowrap !important;
    }
    /* 폴더 열면 알약·말풍선 숨기고 캐릭터는 작아져 가장자리로 비킨다 */
    body.folder-open #guide-pill { display: none !important; }
    body.folder-open #bubble { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }
    body.folder-open #pet {
      opacity: 0.55 !important; pointer-events: none !important;
      transform: translate(-38vw, 34vh) scale(0.62) !important;
      transform-origin: 50% 100% !important;
    }
    /* 말풍선이 캐릭터보다 위에 떠서 가리지 않게 크기 제한 */
    #bubble { max-width: min(220px, calc(100vw - 28px)) !important; z-index: 57 !important; }
  `;
  document.head.appendChild(style);

  function overlap(a, b) {
    return a.width && b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  }

  function tidy() {
    if (document.hidden) return;
    const pet = $('#pet'), pill = $('#guide-pill'), bubble = $('#bubble');
    const folderOpen = document.body.classList.contains('folder-open');

    // 알약 문구와 화면 안 위치 보장
    if (pill && !folderOpen) {
      if (!/바로가기/.test(pill.textContent)) pill.textContent = '바로가기, 텍스트로 말하기';
      const r = pill.getBoundingClientRect();
      if (!r.width || r.bottom > innerHeight + 4 || r.top < 0 || r.left < 0 || r.right > innerWidth + 4) {
        pill.style.position = 'fixed';
        pill.style.left = '50%';
        pill.style.right = 'auto';
        pill.style.top = 'auto';
        pill.style.bottom = 'calc(env(safe-area-inset-bottom) + 14px)';
        pill.style.translate = '-50% 0';
      }
    }

    // 말풍선이 캐릭터·알약·입력칸을 가리면 위쪽 빈자리로 비킨다
    if (bubble && bubble.classList.contains('show') && !folderOpen) {
      bubble.style.translate = '';
      const b = bubble.getBoundingClientRect();
      let dy = 0, dx = 0;
      for (const el of [pet, pill, $('#ask'), $('#quick-actions')]) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (overlap(b, r)) dy = Math.min(dy, Math.floor(r.top - b.bottom - 10));
      }
      // 위로 올리면 화면 밖으로 나갈 때만 옆으로 비킨다
      if (dy && b.top + dy < 8) {
        dy = Math.max(dy, 8 - b.top);
        dx = b.left + b.width / 2 < innerWidth / 2 ? 24 : -24;
      }
      bubble.style.translate = (dx || dy) ? `${dx}px ${dy}px` : '';
    }
  }
  // v237: 같은 tidy가 fix197(200ms)·fix198(250ms)·fix201(500ms)에도 있어 350ms 인터벌은 끈다(중복).
  document.addEventListener('click', () => setTimeout(tidy, 80), true);
  tidy();
})();
