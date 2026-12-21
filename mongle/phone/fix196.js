// v196: 사용 설명 추가, 버전 표시 최신본 맞춤
(function(){
  try{ if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js?v=196',{updateViaCache:'none'}).then(function(r){try{r.update()}catch(e){}}).catch(function(){}); } }catch(e){}
  function badge(){ var b=document.getElementById('ver-badge'); if(!b){ b=document.createElement('div'); b.id='ver-badge'; b.style.cssText='position:fixed;top:8px;right:10px;z-index:9999;font-size:11px;opacity:.55;pointer-events:none'; document.body.appendChild(b);} b.textContent='v'+(window.__DONGCHIMI_VERSION__||228); var v=document.getElementById('ver'); if(v) v.textContent='v'+(window.__DONGCHIMI_VERSION__||228); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',badge); else badge();
  setInterval(badge,2000);
})();
