// v252 (2027-01-02 사용자 승인): 상단 안내 배너(#dc198-limit)와 상단 요소 겹침 0px.
// 브라우저로 열면 홈센터(#settings) 안의 한계 안내 배너(#dc198-limit)가 화면 맨 위에 늘 보이는데,
// 그 배너가 v252 배지·마이크 점(#listen-state)·유결 이름표(#dc-nameplate)·머리글(.top)·기본 아이콘 줄(#default-home)을 덮고 있었다.
// 배너가 실제로 보이는 동안 그 높이만큼(--dc252-shift) 상단 요소들을 아래로 밀어 내 겹침을 없앤다.
// 배너가 없거나 숨겨지면 --dc252-shift를 지워 각 요소가 원래 기본 자리로 돌아간다.
// 캐릭터 그림(37종·8방향)·목소리·확정 디자인은 건드리지 않는다. 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix252) return;

  const html = document.documentElement;
  const style = document.createElement('style');
  style.id = 'dc-fix252';
  style.textContent = `
    /* 배너가 보일 때만 --dc252-shift(px)가 생긴다. 값이 없으면 각 요소의 기존 기본값 그대로. */
    html body #dc-version-badge{ top: calc(env(safe-area-inset-top, 0px) + 2px + var(--dc252-shift, 0px)) !important; }
    html body #listen-state{ top: calc(env(safe-area-inset-top, 0px) + 8px + var(--dc252-shift, 0px)) !important; }
    html body:not(.settings-open):not(.folder-open) #dc-nameplate{ top: calc(env(safe-area-inset-top, 0px) + 30px + var(--dc252-shift, 0px)) !important; }
    html body:not(.screen-mode) .top{ margin-top: var(--dc252-shift, 0px) !important; }
    html body:not(.screen-mode) #default-home{ top: calc(env(safe-area-inset-top, 0px) + 64px + var(--dc252-shift, 0px)) !important; }
  `;
  document.head.appendChild(style);

  // 화면 위쪽에 실제로 그려지고 있는 배너의 아랫선(px). 없거나 숨겨져 있으면 0.
  function bannerBottom() {
    const note = document.getElementById('dc198-limit');
    if (!note) return 0;
    const cs = getComputedStyle(note);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return 0;
    const r = note.getBoundingClientRect();
    if (r.width < 80 || r.height < 8 || r.bottom <= 0 || r.top > innerHeight / 2) return 0;
    return r.bottom;
  }

  let lastShift = -1, updating = false;
  function sync() {
    if (updating) return;
    updating = true;
    try {
      const bottom = bannerBottom();
      // 배너 아랫선 + 4px 숨 쉴 틈. (390px 폭에서 배너 bottom 67.7 → shift 72px)
      const shift = bottom > 0 ? Math.max(0, Math.round(bottom + 4)) : 0;
      if (shift !== lastShift) {
        lastShift = shift;
        if (shift > 0) html.style.setProperty('--dc252-shift', shift + 'px');
        else html.style.removeProperty('--dc252-shift');
        // 머리글(.top) 여백이 바뀌면 무대(#stage) 위치·높이가 달라진다 — app.js·fix248이 다시 재도록 resize를 알린다.
        try { window.dispatchEvent(new Event('resize')); } catch (e) { /* 무시 */ }
      }
    } finally { updating = false; }
  }

  sync();   // 이 스크립트는 app.js(module, 지연 실행)보다 먼저 돈다 — 처음부터 밀어 둔 자리로 무대를 잡게 한다
  document.addEventListener('DOMContentLoaded', sync);
  addEventListener('load', sync);
  addEventListener('resize', sync);
  addEventListener('orientationchange', sync);
  setInterval(sync, 800);

  window.__fix252 = { version: 252, sync, shift: () => lastShift, bannerBottom };
})();
