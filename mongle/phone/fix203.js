// v203: 제작소 공통 규칙 적용. 두 번 누르면 음성으로 답하고 듣기, 목소리 하나로 고정,
// 형태 비율 유지·말풍선 겹침 방지·알약 보이기. 실제 아이폰 확인 전 완료가 아니다.
(() => {
  const $ = (s) => document.querySelector(s);
  try { navigator.serviceWorker?.register('sw.js?v=203', {updateViaCache:'none'}).then(r=>r.update&&r.update()).catch(()=>{}); } catch(e){}
  const style = document.createElement('style');
  style.textContent = `
    #pet{aspect-ratio:1/1 !important;will-change:transform}
    #pet img,#pet svg{object-fit:contain !important;width:100% !important;height:100% !important}
    #bubble{max-width:min(190px,calc(100vw - 32px)) !important;box-sizing:border-box !important;pointer-events:none !important}
    #bubble-actions button{pointer-events:auto !important}
    #guide-pill{visibility:visible}
  `;
  document.head.appendChild(style);
  function badge(){ const l='v'+(window.__DONGCHIMI_VERSION__||228); const b=document.getElementById('ver-badge'); if(b) b.textContent=l; const v=document.getElementById('ver'); if(v) v.textContent=l; }
  badge(); setInterval(badge, 1000);
  let voice=null;
  function pick(){ try{ const vs=speechSynthesis.getVoices()||[]; const ko=vs.filter(v=>/^ko/i.test(v.lang||'')); voice=ko.find(v=>/yuna|sora|seoyeon|female|여성/i.test(v.name))||ko[0]||voice; }catch(e){} return voice; }
  if ('speechSynthesis' in window) {
    pick(); speechSynthesis.addEventListener?.('voiceschanged', pick);
    const orig=speechSynthesis.speak.bind(speechSynthesis); let last='',at=0;
    speechSynthesis.speak=(u)=>{ try{ if(u&&u.text){ const n=Date.now(); if(u.text===last&&n-at<1200) return; last=u.text; at=n; const v=pick(); if(v)u.voice=v; u.lang='ko-KR'; u.pitch=1.15; u.rate=1.02; } }catch(e){} orig(u); };
  }
  let lastTap=0,dx=0,dy=0,redispatch=false;
  document.addEventListener('pointerdown',e=>{ if(e.target.closest&&e.target.closest('#pet')){dx=e.clientX;dy=e.clientY;} },true);
  document.addEventListener('pointerup',e=>{
    if(redispatch) return;
    if(!(e.target.closest&&e.target.closest('#pet'))) return;
    if(Math.hypot(e.clientX-dx,e.clientY-dy)>14) return;
    const now=Date.now();
    if(now-lastTap>=450){ lastTap=now; return; }
    lastTap=0;
    // 앱 본체가 이미 듣기를 시작했는지 잠시 뒤 확인하고, 음성 답이 없으면 여기서 말한다.
    setTimeout(()=>{
      const state=($('#listen-state')||{}).textContent||'';
      const speaking = 'speechSynthesis' in window && speechSynthesis.speaking;
      if(!speaking){
        try{ const u=new SpeechSynthesisUtterance('네! 말씀하세요'); speechSynthesis.speak(u); }catch(e){}
      }
      if(!/듣고|말씀하세요/.test(state)){
        redispatch=true;
        $('#pet')?.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));
        setTimeout(()=>redispatch=false,600);
      }
    },350);
  },true);
})();
