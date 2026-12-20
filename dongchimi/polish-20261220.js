// 다운로드 사이트 전수 다듬기: 겹침·가로 넘침·화면 이탈 시 소리 종료. 로고와 링크 미리보기는 건드리지 않는다.
(() => {
  if(window.__dlPolish1220) return; window.__dlPolish1220=true;
  const s=document.createElement('style');
  s.textContent=`
    html,body{overflow-x:hidden !important}
    img{max-width:100% !important;height:auto}
    [class*="bubble"],[id*="bubble"]{max-width:min(220px,calc(100vw - 28px)) !important;max-height:30vh !important;overflow:auto !important;word-break:keep-all !important;pointer-events:none !important}
    input,textarea,select{font-size:16px !important}
  `;
  document.head.appendChild(s);
  function stopSound(){try{speechSynthesis.cancel();}catch(e){}document.querySelectorAll('audio,video').forEach(m=>{try{m.pause();}catch(e){}});}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound();});
  addEventListener('pagehide',stopSound); addEventListener('blur',stopSound);
})();
