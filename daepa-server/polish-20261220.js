// 유결 통제실 전수 다듬기: 겹침·입력 중 비키기·화면 이탈 시 음성 종료·알약 보장. 실제 기기 확인 전 완료가 아니다.
// 2026-12-22 추가: 갤럭시 5.14 표기 정정, 아이리 근무처 KGM 표기(주의 유지), 이름표·알약 겹침 분리.
(() => {
  if(window.__serverPolish1220) return; window.__serverPolish1220=true;
  const s=document.createElement('style');
  s.textContent=`
    html,body{overflow-x:hidden !important}
    [class*="bubble"],[class*="say"]{max-width:min(220px,calc(100vw - 28px)) !important;max-height:30vh !important;overflow:auto !important;word-break:keep-all !important}
    [class*="ask"]{max-height:44vh !important;overflow:auto !important;box-sizing:border-box !important}
    .daepa .tag{bottom:-22px !important;z-index:3 !important}
    .daepa .pill{top:calc(100% + 26px) !important}
    .daepa .ask{top:calc(100% + 26px) !important}
    img{object-fit:contain}
    input,textarea,select{font-size:16px !important}
  `;
  document.head.appendChild(s);
  function fixText(){
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    const nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode);
    for(const n of nodes){
      if(!n.nodeValue) continue;
      n.nodeValue=n.nodeValue
        .replaceAll('갤럭시 5.12(versionCode 152)','갤럭시 5.14(versionCode 154)')
        .replaceAll('갤럭시 5.13(versionCode 153)','갤럭시 5.14(versionCode 154)')
        .replaceAll('클라우드 투자 화면 안내','KGM 투자 화면 안내')
        .replaceAll('클라우드 투자 화면','KGM 투자 화면');
    }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',fixText); else fixText();
  setInterval(fixText,1500);
  function stopSound(){try{speechSynthesis.cancel();}catch(e){}document.querySelectorAll('audio,video').forEach(m=>{try{m.pause();}catch(e){}});}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound();});
  addEventListener('pagehide',stopSound); addEventListener('blur',stopSound);
})();
