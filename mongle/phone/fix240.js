// v240: 실제 아이폰 제보(2026-12-23 17:57) 수정.
//  유결은 오른쪽 아래에 있는데 이름표 '유결'은 오른쪽 위, 알약은 화면 가운데에 떨어져 있었다.
//  원인: fix238이 이름표를 우측 상단에 고정했고, fix239가 알약을 화면 가로 정중앙에 고정했다.
//  수정: 이름표는 몸 머리 위 가운데, 알약은 몸 중앙 아래에 붙어 몸을 따라간다.
//  화면 가장자리에서는 잘리지 않게 안쪽으로만 당긴다. 디자인·자산·걷기는 바꾸지 않는다.
(() => {
  if (window.__fix240) return;
  window.__fix240 = true;

  const style = document.createElement('style');
  style.id = 'dc-fix240';
  style.textContent = `
    html body.screen-mode #dc-nameplate.dc240-plate{
      position: fixed !important; left: 0 !important; top: 0 !important;
      right: auto !important; bottom: auto !important; margin: 0 !important;
      transform: translate3d(var(--dc240-nx, 8px), var(--dc240-ny, 8px), 0) !important;
      translate: none !important; pointer-events: none !important;
    }
    html body.screen-mode #stage > #guide-pill.dc240-pill{
      transform: translate3d(var(--dc240-px, 8px), var(--dc240-py, 100px), 0) !important;
      left: 0 !important; top: 0 !important; right: auto !important; bottom: auto !important;
      translate: none !important;
    }
    /* 좁은 화면에서는 알약을 조금 줄여 몸 중앙 아래에 더 가깝게 붙인다 */
    @media (max-width: 430px){
      html body.screen-mode #stage > #guide-pill.dc240-pill{
        font-size: 12px !important; padding: 5px 10px !important;
      }
    }
  `;
  document.head.appendChild(style);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function tick240() {
    try {
      const pet = document.getElementById('pet');
      if (!pet) return;
      const pr = pet.getBoundingClientRect();
      if (pr.width < 8 || pr.height < 8) return;
      const cx = pr.left + pr.width / 2;
      const vw = innerWidth, vh = innerHeight;
      const b = document.body.classList;
      const home = b.contains('screen-mode') && !b.contains('folder-open') && !b.contains('folder-opening')
        && !b.contains('settings-open') && !b.contains('sensitive-folder');

      // 이름표: 머리 위 가운데 (몸을 따라감)
      const plate = document.getElementById('dc-nameplate');
      if (plate && home) {
        const pw = plate.offsetWidth || 44, ph = plate.offsetHeight || 22;
        const x = Math.round(clamp(cx - pw / 2, 8, Math.max(8, vw - 8 - pw)));
        const y = Math.round(clamp(pr.top - ph - 4, 8, Math.max(8, vh - 8 - ph)));
        plate.classList.add('dc240-plate');
        plate.style.setProperty('--dc240-nx', x + 'px');
        plate.style.setProperty('--dc240-ny', y + 'px');
      } else if (plate) {
        plate.classList.remove('dc240-plate');
      }

      // 알약: 몸 중앙 아래 (몸을 따라감). 발밑 공간이 모자라면 몸에 겹치지 않게
      // 화면 안쪽 한계까지만 올리고, 그래도 겹치면 몸 옆 빈 쪽에 붙인다.
      const pill = document.getElementById('guide-pill');
      if (pill && home && !b.contains('show-ask') && !b.contains('typing') && !b.contains('keyboard-open')) {
        const pw = pill.offsetWidth || 170, ph = pill.offsetHeight || 26;
        let x = Math.round(clamp(cx - pw / 2, 8, Math.max(8, vw - 8 - pw)));
        let y = Math.round(pr.bottom + 4);
        const maxY = vh - 8 - ph;
        if (y > maxY) {
          y = Math.round(maxY);
          if (y < pr.bottom && x < pr.right && x + pw > pr.left) {
            const leftX = Math.round(pr.left - 8 - pw);
            const rightX = Math.round(pr.right + 8);
            if (leftX >= 8) x = leftX;
            else if (rightX + pw <= vw - 8) x = rightX;
          }
        }
        pill.classList.remove('dc239-pill');
        pill.classList.add('dc240-pill');
        pill.style.setProperty('--dc240-px', x + 'px');
        pill.style.setProperty('--dc240-py', y + 'px');
      } else if (pill) {
        pill.classList.remove('dc240-pill');
      }
    } catch (e) { /* 다음 차례에 다시 */ }
  }

  setInterval(tick240, 33);
  addEventListener('resize', tick240);
  addEventListener('orientationchange', tick240);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick240(); });
  tick240();
})();
