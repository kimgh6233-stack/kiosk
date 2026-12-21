// v210: 월요일 게시 준비 점검. 루나 크기 일정, 알약 보장, 이탈 시 음성 종료.
(() => {
  if (window.__dongchimiFix210) return; window.__dongchimiFix210 = true;
  const style = document.createElement('style');
  style.textContent = `
    :root{--dc210-luna-w:104px;--dc210-luna-h:120px}
    html,body{overflow-x:hidden!important}
    p,li,button{word-break:keep-all!important;overflow-wrap:anywhere!important}
  `;
  document.head.appendChild(style);
  function stopVoice() { try { speechSynthesis.cancel(); } catch (e) {} }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopVoice(); });
  addEventListener('pagehide', stopVoice);
  function ensureVersion() {
    let el = document.getElementById('dc-version-badge');
    if (!el) {
      el = document.createElement('div'); el.id = 'dc-version-badge';
      el.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 6px);right:8px;z-index:2147483000;font:700 11px system-ui;color:#fff;background:rgba(0,0,0,.45);border-radius:999px;padding:2px 7px;pointer-events:none';
      document.body.appendChild(el);
    }
    el.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureVersion); else ensureVersion();
})();
