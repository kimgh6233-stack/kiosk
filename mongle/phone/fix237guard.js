// v237: 아이폰 동치미 렉 줄이기 문지기(다른 스크립트보다 먼저 실행되어야 해서 <head>에서 부른다).
// 1) 화면이 숨겨졌을 때(잠금·다른 앱으로 감)는 짧은 setInterval 콜백을 부르지 않는다.
// 2) 캐릭터가 쉬고 있을 때는 requestAnimationFrame을 30fps로만 돌린다.
//    걷기·점프·행동·끌기·폴더 여는 중·말풍선 카운트다운·손가락이 닿아 있을 때는 바로 60fps.
//    (app.js tick과 fix215 알약 배치가 같은 프레임에 겹쳐 돌던 것을 한 프레임에 한 번으로 합친다)
(() => {
  if (window.__dcGuard237) return;
  window.__dcGuard237 = true;

  // 1) 숨김 상태 타이머 건너뛰기
  const oSetInterval = window.setInterval.bind(window);
  window.setInterval = function (fn, ms) {
    if (typeof fn !== 'function') return oSetInterval(fn, ms);
    return oSetInterval(function () {
      if (document.hidden) return;
      return fn.apply(this, arguments);
    }, ms);
  };

  // 2) 쉬는 동안 rAF 30fps
  const oRAF = window.requestAnimationFrame.bind(window);
  const oCAF = window.cancelAnimationFrame.bind(window);
  const pending = new Map();
  let seq = 0;
  let lastRun = -1000;
  let lastPointer = -10000;
  for (const t of ['pointerdown', 'pointermove', 'touchstart', 'touchmove']) {
    addEventListener(t, (e) => { if (e.isTrusted) lastPointer = performance.now(); }, { capture: true, passive: true });
  }
  function calm() {
    const pet = document.getElementById('pet');
    if (!pet) return false;
    if (pet.classList.contains('walking') || pet.classList.contains('block-tap')) return false;
    const act = pet.dataset.act || 'rest';
    if (act !== 'rest' && act !== 'idle') return false;
    const b = document.body.classList;
    if (b.contains('layout-dragging') || b.contains('carrying') || b.contains('folder-opening') ||
        b.contains('picking') || b.contains('wait-tap')) return false;
    if (performance.now() - lastPointer < 400) return false;
    // 말풍선(.show/.counting)은 멈춰 선 몸 곁에 붙어 있고 글자만 타이머로 바뀌므로 30fps로도 충분하다.
    return true;
  }
  window.requestAnimationFrame = function (fn) {
    if (!calm()) return oRAF(fn);
    const id = ++seq;
    const st = { raf: 0, dead: false };
    const step = (t) => {
      if (st.dead) return;
      if (t - lastRun < 26) { st.raf = oRAF(step); return; }   // 이번 프레임은 건너뛰고 다음 프레임에
      lastRun = t;
      pending.delete(id);
      fn.call(window, t);
    };
    st.raf = oRAF(step);
    pending.set(id, st);
    return id;
  };
  window.cancelAnimationFrame = function (id) {
    const st = pending.get(id);
    if (st) { st.dead = true; pending.delete(id); oCAF(st.raf); return; }
    return oCAF(id);
  };
})();
