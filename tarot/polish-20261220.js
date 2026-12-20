// 타로 루나 전수 다듬기: 가리기·겹침·입력 중 비키기·화면 이탈 시 음악/음성 종료. 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if(window.__tarotPolish1220) return; window.__tarotPolish1220=true;
  const s=document.createElement('style');
  s.textContent=`
    html,body{overflow-x:hidden !important}
    #luna-guide .lg-bubble{max-width:min(210px,calc(100vw - 28px)) !important;max-height:30vh !important;overflow:auto !important;word-break:keep-all !important;pointer-events:none !important}
    #luna-sheet,#luna-ask{max-height:42vh !important;overflow:auto !important;box-sizing:border-box !important}
    #luna-guide img{object-fit:contain !important;aspect-ratio:1/1 !important}
    body.luna-typing #luna-guide{transform:scale(.72) !important;transform-origin:bottom right !important}
    body.luna-typing #luna-guide .lg-bubble{display:none !important}
    input,textarea,select{font-size:16px !important}
  `;
  document.head.appendChild(s);
  function stopSound(){
    try{speechSynthesis.cancel();}catch(e){}
    document.querySelectorAll('audio').forEach(a=>{try{a.pause();a.muted=true;}catch(e){}});
    const btn=document.getElementById('bgmBtn');
    if(btn){btn.setAttribute('aria-pressed','false');btn.setAttribute('aria-label','배경 음악 켜기');const tx=btn.querySelector('.bgm-tx');if(tx)tx.textContent='음악 켜기';}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound();});
  addEventListener('pagehide',stopSound); addEventListener('blur',stopSound);
  document.addEventListener('focusin',e=>{if(e.target.matches&&e.target.matches('input,textarea,select'))document.body.classList.add('luna-typing');});
  document.addEventListener('focusout',()=>setTimeout(()=>{if(!document.activeElement||!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))document.body.classList.remove('luna-typing');},80));
  function clamp(){
    const root=document.getElementById('luna-guide'); if(!root) return;
    const r=root.getBoundingClientRect();
    if(r.width&&(r.right<8||r.left>innerWidth-8||r.bottom<8||r.top>innerHeight-8)){
      root.style.setProperty('right','10px','important');root.style.setProperty('left','auto','important');
      root.style.setProperty('bottom','calc(12px + env(safe-area-inset-bottom))','important');root.style.setProperty('top','auto','important');
    }
  }
  setInterval(clamp,900); clamp();
})();
