// v199: 루나가 제자리에서 렉 걸린 것처럼 떨리며 왔다갔다하는 현상 수정.
// 이동 목표가 자주 바뀌면 방향이 흔들리므로, 가까운 목표 변경과 방향 뒤집힘은
// 잠시 무시하고, 도착하면 멈춰 쉬게 한다. 드래그 중에는 손가락을 즉시 따라온다.
(() => {
  const pet = document.getElementById('pet');
  if (!pet) return;

  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js?v=199', { updateViaCache: 'none' })
        .then((reg) => reg.update && reg.update()).catch(() => {});
    }
  } catch (e) {}

  const style = document.createElement('style');
  style.textContent = `
    /* 위치 전환을 짧고 부드럽게: 긴 전환 중에 목표가 바뀌면 되돌아오는 떨림이 생긴다 */
    body:not(.dc197-dragging) #pet{transition:left 260ms ease-out,top 260ms ease-out,opacity 180ms ease !important}
    /* 도착해 쉬는 동안에는 전환과 통통 튀는 움직임을 멈춘다 */
    #pet.dc199-rest{transition:opacity 180ms ease !important}
    #pet.dc199-rest #hop{animation:none !important}
    /* 방향 전환에 여유를 둔다 */
    #flip{transition:transform 260ms ease-out !important}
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
  badge();
  setInterval(badge, 1000);

  const num = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : null;
  };
  const pos = () => ({ x: num(pet.style.left), y: num(pet.style.top) });

  let accepted = pos();
  let acceptedAt = performance.now();
  let lastDir = { x: 0, y: 0 };
  let guard = false;
  let restTimer = 0;

  function scheduleRest() {
    clearTimeout(restTimer);
    restTimer = setTimeout(() => pet.classList.add('dc199-rest'), 700);
  }
  scheduleRest();

  function revert() {
    if (accepted.x == null || accepted.y == null) return;
    guard = true;
    pet.style.left = accepted.x + 'px';
    pet.style.top = accepted.y + 'px';
    requestAnimationFrame(() => { guard = false; });
  }

  const observer = new MutationObserver(() => {
    if (guard) return;
    if (document.body.classList.contains('dc197-dragging')) {
      accepted = pos();
      acceptedAt = performance.now();
      pet.classList.remove('dc199-rest');
      scheduleRest();
      return;
    }
    const p = pos();
    if (p.x == null || p.y == null) return;
    if (accepted.x == null || accepted.y == null) {
      accepted = p;
      acceptedAt = performance.now();
      return;
    }
    const dx = p.x - accepted.x;
    const dy = p.y - accepted.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;
    const now = performance.now();
    const since = now - acceptedAt;
    const dir = { x: Math.sign(dx), y: Math.sign(dy) };
    const reversed = (dir.x && lastDir.x && dir.x !== lastDir.x) ||
                     (dir.y && lastDir.y && dir.y !== lastDir.y);

    // 가까운 자리에서 방향만 뒤집히거나, 짧은 시간에 목표가 계속 바뀌면 무시한다.
    // 멀리 가는 분명한 이동(앱·폴더로 가기)은 그대로 둔다.
    if ((dist < 30 && since < 1400) || (reversed && dist < 70 && since < 1200) ||
        (dist < 55 && since < 450)) {
      revert();
      return;
    }

    accepted = p;
    acceptedAt = now;
    if (dir.x) lastDir.x = dir.x;
    if (dir.y) lastDir.y = dir.y;
    pet.classList.remove('dc199-rest');
    scheduleRest();
  });
  observer.observe(pet, { attributes: true, attributeFilter: ['style'] });

  // 화면이 숨었다 돌아오면 쌓인 전환이 한꺼번에 재생되지 않게 현재 자리에서 쉰다.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      accepted = pos();
      acceptedAt = performance.now();
      pet.classList.add('dc199-rest');
      scheduleRest();
    }
  });
})();
