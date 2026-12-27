// 월요일 게시 준비: 루나 크기 일정·글자 깨짐 방지·카드 화면/이탈 시 음악과 음성 종료.
(() => {
  if (window.__tarotMondayReady) return; window.__tarotMondayReady = true;
  const style = document.createElement('style');
  style.textContent = `
    html,body{overflow-x:hidden!important}
    p,li,.lg-item,.lg-answer{word-break:keep-all!important;overflow-wrap:anywhere!important;text-align:left!important;letter-spacing:normal!important}
    /* transform은 루나 이동 좌표(translate)라 절대 지우지 않는다. 지우면 다리만 움직이고 몸은 제자리에 고정된다. */
    #luna-guide,body.luna-open #luna-guide{scale:1!important}
    #luna-guide img{object-fit:contain!important;aspect-ratio:1/1!important}
    #luna-guide .lg-bubble{max-width:min(190px,calc(100vw - 150px))!important;max-height:24dvh!important;overflow:auto!important;pointer-events:none!important}
    #luna-sheet{max-height:40dvh!important;width:min(88vw,360px)!important;overflow:auto!important;box-sizing:border-box!important}
    input,textarea,select{font-size:16px!important}
    img{max-width:100%}
  `;
  document.head.appendChild(style);
  function stopSound() {
    try { speechSynthesis.cancel(); } catch (e) {}
    /* 2026-12-21: BGM 정지·버튼 표시는 index.html의 재생기 하나만 거칩니다(상태 어긋남 방지). */
    try { document.dispatchEvent(new CustomEvent('tarot-bgm-stop')); } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopSound(); });
  addEventListener('pagehide', stopSound);
  /* 카드 고르기(두 번째 페이지) iframe을 누르면 부모 창 blur가 떠요.
     그때는 음악을 끊지 않고 첫 페이지의 음악을 그대로 이어서 들려 줍니다. */
  function leftForReal() {
    if (document.body.classList.contains('tarot-pick-open')) return false;
    const ae = document.activeElement;
    if (ae && ae.tagName === 'IFRAME') return false;
    return true;
  }
  addEventListener('blur', () => { setTimeout(() => { if (leftForReal()) stopSound(); }, 0); });
  new MutationObserver(() => {
    /* 카드 고르기 iframe이 열려도 BGM은 이어서 재생하고, 루나 목소리만 정리합니다. */
    if (document.body.classList.contains('tarot-pick-open')) { try { speechSynthesis.cancel(); } catch (e) {} }
  }).observe(document.body, {attributes:true, attributeFilter:['class']});
  document.addEventListener('click', e => {
    /* 크몽 등 바깥으로 나가는 링크만 음악을 멈춥니다(카드 고르기는 같은 페이지 안 iframe). */
    const a = e.target.closest && e.target.closest('a[href*="kmong.com"]');
    if (a) stopSound();
  }, true);
  function clampLuna() {
    const root = document.getElementById('luna-guide'); if (!root) return;
    /* 2026-12-27: 도크(타로 웹 고정 위치)와 사용자가 끌어 옮긴 자리는 clampLuna 가 건드리지 않습니다 */
    if (root.classList.contains('lg-dock') || window.__lunaDockMoved) return;
    const r = root.getBoundingClientRect();
    if (r.width && (r.right < 8 || r.left > innerWidth - 8 || r.bottom < 8 || r.top > innerHeight - 8)) {
      root.style.setProperty('right','10px','important'); root.style.setProperty('left','auto','important');
      root.style.setProperty('bottom','calc(12px + env(safe-area-inset-bottom))','important'); root.style.setProperty('top','auto','important');
    }
  }
  setInterval(clampLuna, 900); clampLuna();
})();
