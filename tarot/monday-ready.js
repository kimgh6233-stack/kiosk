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
  addEventListener('pagehide', stopSound); addEventListener('blur', stopSound);
  new MutationObserver(() => {
    if (document.body.classList.contains('tarot-pick-open')) stopSound();
  }).observe(document.body, {attributes:true, attributeFilter:['class']});
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href*="pick.html"],a[href*="kmong.com"]');
    if (a) stopSound();
  }, true);
  function clampLuna() {
    const root = document.getElementById('luna-guide'); if (!root) return;
    const r = root.getBoundingClientRect();
    if (r.width && (r.right < 8 || r.left > innerWidth - 8 || r.bottom < 8 || r.top > innerHeight - 8)) {
      root.style.setProperty('right','10px','important'); root.style.setProperty('left','auto','important');
      root.style.setProperty('bottom','calc(12px + env(safe-area-inset-bottom))','important'); root.style.setProperty('top','auto','important');
    }
  }
  setInterval(clampLuna, 900); clampLuna();
})();
