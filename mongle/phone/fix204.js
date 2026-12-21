// v204 전수 다듬기: 가리기·겹침·떨림·알약·듣기·음성·금융/전화 카운트다운 금지·화면 이탈 시 소리 종료.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix204) return; window.__fix204 = true;
  try { navigator.serviceWorker?.register('sw.js?v=204', {updateViaCache:'none'}).then(r=>r.update&&r.update()).catch(()=>{}); } catch(e){}
  const style=document.createElement('style');
  style.textContent=`
    html,body{overflow-x:hidden !important}
    #pet{aspect-ratio:1/1 !important;max-width:34vw !important}
    #pet img,#pet svg,#pet canvas{object-fit:contain !important;width:100% !important;height:100% !important}
    #bubble,.bubble{max-width:min(200px,calc(100vw - 28px)) !important;max-height:32vh !important;overflow:auto !important;box-sizing:border-box !important;word-break:keep-all !important;pointer-events:none !important}
    #bubble button,.bubble button{pointer-events:auto !important}
    #guide-pill{max-width:calc(100vw - 24px) !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important}
    [class*="countdown"],[id*="countdown"],[class*="guide-window"],[class*="ask-window"]{max-width:calc(100vw - 24px) !important;max-height:38vh !important;overflow:auto !important;box-sizing:border-box !important}
    input,textarea,select{font-size:16px !important}
  `;
  document.head.appendChild(style);
  const badge=()=>{const l='v'+(window.__DONGCHIMI_VERSION__||228);['ver-badge','ver'].forEach(id=>{const b=document.getElementById(id);if(b)b.textContent=l;});};
  badge(); setInterval(badge,1000);
  function stopSound(){
    try{speechSynthesis.cancel();}catch(e){}
    document.querySelectorAll('audio,video').forEach(m=>{try{m.pause();}catch(e){}});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound();});
  addEventListener('pagehide',stopSound); addEventListener('blur',stopSound);
  const DANGER=/금융|은행|증권|카드사|결제|송금|이체|전화|통화|전화 걸|mPOP|삼성증권/i;
  const COUNT=/\d+\s*초\s*(뒤|후)|카운트다운|눌러 열|열게요/;
  function guard(){
    document.querySelectorAll('body *').forEach(el=>{
      if(el.children.length>3) return;
      const t=(el.textContent||'').trim();
      if(t.length>10 && t.length<220 && DANGER.test(t) && COUNT.test(t)){
        el.textContent='금융·전화 앱은 제가 열지 않아요. 아이콘을 직접 눌러 주세요.';
      }
    });
    // 알약 문구·위치 보장
    const pill=document.getElementById('guide-pill');
    const folder=document.querySelector('.folder-open,[data-folder-open="true"]');
    if(pill && !folder){
      if(!/바로가기, 텍스트로 말하기/.test(pill.textContent||'')) pill.textContent='바로가기, 텍스트로 말하기';
      const r=pill.getBoundingClientRect();
      if(r.width && (r.bottom>innerHeight-4 || r.top<0 || r.left<0 || r.right>innerWidth)){
        pill.style.setProperty('position','fixed','important');
        pill.style.setProperty('left','50%','important');
        pill.style.setProperty('transform','translateX(-50%)','important');
        pill.style.setProperty('bottom','calc(12px + env(safe-area-inset-bottom))','important');
        pill.style.setProperty('top','auto','important');
        pill.style.setProperty('z-index','9999','important');
      }
      pill.style.visibility='visible';
    }
    // 캐릭터가 화면 밖으로 나가면 안쪽으로
    const pet=document.getElementById('pet');
    if(pet){
      const r=pet.getBoundingClientRect();
      if(r.width && (r.right<8||r.left>innerWidth-8||r.bottom<8||r.top>innerHeight-8)){
        pet.style.setProperty('left',Math.max(8,innerWidth-r.width-12)+'px','important');
        pet.style.setProperty('top',Math.max(8,innerHeight-r.height-76)+'px','important');
      }
    }
    // 말풍선이 알약을 가리면 위로
    const bub=document.getElementById('bubble');
    if(bub && pill && bub.offsetParent!==null){
      const br=bub.getBoundingClientRect(), pr=pill.getBoundingClientRect();
      if(br.width&&pr.width&&br.bottom>pr.top&&br.top<pr.bottom&&br.right>pr.left&&br.left<pr.right){
        bub.style.setProperty('transform','translateY(-'+Math.ceil(br.bottom-pr.top+8)+'px)','important');
      }
    }
  }
  setInterval(guard,700); guard();
  new MutationObserver(()=>{clearTimeout(window.__g204);window.__g204=setTimeout(guard,120);}).observe(document.body,{childList:true,subtree:true,characterData:true});
})();
