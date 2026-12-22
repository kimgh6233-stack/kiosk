// v235: 이름표 상시 표시, 빠른 칩 잘림 수정.
(() => {
  if (window.__fix235) return; window.__fix235 = true;
  const s = document.createElement('style'); s.id='dc-fix235';
  s.textContent = `
    #dc-nameplate{position:fixed !important;left:14px !important;top:calc(env(safe-area-inset-top,0px) + 42px) !important;
      z-index:2147483000 !important;display:block !important;visibility:visible !important;opacity:1 !important;
      padding:5px 11px;border-radius:999px;background:rgba(10,18,14,.78);color:#fff;
      font:700 13px/1.3 system-ui,sans-serif;pointer-events:none;text-shadow:0 1px 2px rgba(0,0,0,.7)}
    body.settings-open #dc-nameplate,body.folder-open #dc-nameplate{display:none !important}
    html body #quick-actions{left:50% !important;right:auto !important;width:min(360px,calc(100vw - 24px)) !important;
      transform:translateX(-50%) !important;grid-template-columns:repeat(3,1fr) !important;gap:6px !important;overflow:visible !important}
    html body #quick-actions.open{display:grid !important}
    html body #quick-actions button{min-width:0 !important;overflow:visible !important;text-overflow:clip !important;
      white-space:nowrap !important;font-size:12px !important;padding:8px 2px !important;letter-spacing:-.03em !important}
  `;
  document.head.appendChild(s);
  let plate=document.getElementById('dc-nameplate');
  if(!plate){plate=document.createElement('div');plate.id='dc-nameplate';document.body.appendChild(plate);}
  const sync=()=>{const l=document.getElementById('pet-name-label');const t=(l&&l.textContent.trim())||'무파 · 은결';if(plate.textContent!==t)plate.textContent=t;};
  sync(); setInterval(sync,1000);
})();
