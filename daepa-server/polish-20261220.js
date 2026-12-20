// 유결 통제실 전수 다듬기: 겹침·입력 중 비키기·화면 이탈 시 음성 종료·알약 보장. 실제 기기 확인 전 완료가 아니다.
(() => {
  if(window.__serverPolish1220) return; window.__serverPolish1220=true;
  const s=document.createElement('style');
  s.textContent=`
    html,body{overflow-x:hidden !important}
    [class*="bubble"],[class*="say"]{max-width:min(220px,calc(100vw - 28px)) !important;max-height:30vh !important;overflow:auto !important;word-break:keep-all !important}
    [class*="ask"]{max-height:44vh !important;overflow:auto !important;box-sizing:border-box !important}
    img{object-fit:contain}
    input,textarea,select{font-size:16px !important}
  `;
  document.head.appendChild(s);
  function stopSound(){try{speechSynthesis.cancel();}catch(e){}document.querySelectorAll('audio,video').forEach(m=>{try{m.pause();}catch(e){}});}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound();});
  addEventListener('pagehide',stopSound); addEventListener('blur',stopSound);
})();
