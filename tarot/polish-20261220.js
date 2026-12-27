// 타로 루나 전수 다듬기: 가리기·겹침·입력 중 비키기·화면 이탈 시 음악/음성 종료. 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if(window.__tarotPolish1220) return; window.__tarotPolish1220=true;
  const s=document.createElement('style');
  s.textContent=`
    html,body{overflow-x:hidden !important}
    #luna-guide .lg-bubble{max-width:min(210px,calc(100vw - 28px)) !important;max-height:30vh !important;overflow:auto !important;word-break:keep-all !important;pointer-events:none !important}
    #luna-sheet,#luna-ask{max-height:42vh !important;overflow:auto !important;box-sizing:border-box !important}
    #luna-guide img{object-fit:contain !important;aspect-ratio:1/1 !important}
    body.luna-typing #luna-guide{scale:1 !important}
    body.luna-typing #luna-guide .lg-bubble{display:none !important}
    input,textarea,select{font-size:16px !important}
  `;
  document.head.appendChild(s);
  function stopSound(){
    try{speechSynthesis.cancel();}catch(e){}
    /* 2026-12-21: BGM 정지·버튼 표시는 index.html의 재생기 하나만 거칩니다(상태 어긋남 방지). */
    try{document.dispatchEvent(new CustomEvent('tarot-bgm-stop'));}catch(e){}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound();});
  addEventListener('pagehide',stopSound);
  /* 카드 고르기 iframe으로 포커스가 옮겨갈 때의 blur는 이탈이 아니므로 음악을 끊지 않습니다. */
  addEventListener('blur',function(){setTimeout(function(){var ae=document.activeElement;if(document.body.classList.contains('tarot-pick-open')||(ae&&ae.tagName==='IFRAME'))return;stopSound();},0);});
  document.addEventListener('focusin',e=>{if(e.target.matches&&e.target.matches('input,textarea,select'))document.body.classList.add('luna-typing');});
  document.addEventListener('focusout',()=>setTimeout(()=>{if(!document.activeElement||!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))document.body.classList.remove('luna-typing');},80));
  function clamp(){
    const root=document.getElementById('luna-guide'); if(!root) return;
    /* 2026-12-27: 도크(타로 웹 고정 위치)와 사용자가 끌어 옮긴 자리는 clamp 가 건드리지 않습니다 */
    if(root.classList.contains('lg-dock')||window.__lunaDockMoved) return;
    const r=root.getBoundingClientRect();
    if(r.width&&(r.right<8||r.left>innerWidth-8||r.bottom<8||r.top>innerHeight-8)){
      root.style.setProperty('right','10px','important');root.style.setProperty('left','auto','important');
      root.style.setProperty('bottom','calc(12px + env(safe-area-inset-bottom))','important');root.style.setProperty('top','auto','important');
    }
  }
  setInterval(clamp,900); clamp();
})();
