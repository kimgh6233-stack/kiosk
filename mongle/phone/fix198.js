// v198: 카운트다운 말풍선을 작게 해 아이콘을 가리지 않게, 루나 기본 크기를 조금 크게,
// 앱을 연 뒤 검은 화면에 루나만 남지 않게, 말풍선 글자 겹침 방지.
// 아이폰 웹앱은 다른 앱 안쪽을 볼 수 없다는 한계를 솔직히 안내한다.
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const LIMIT = '아이폰 웹앱은 다른 앱 안쪽을 볼 수 없어요. 앱을 연 뒤에는 동치미로 돌아와 주세요.';

  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js?v=198', { updateViaCache: 'none' })
        .then((reg) => reg.update && reg.update()).catch(() => {});
    }
  } catch (e) {}

  const style = document.createElement('style');
  style.textContent = `
    /* 루나 기본 크기: 너무 작지 않게. 사용자가 더 크게 정한 크기는 그대로 둔다. */
    #pet{min-width:94px !important;min-height:94px !important;aspect-ratio:1/1 !important}
    /* 말풍선 글자 겹침 방지: 한 겹으로, 줄간격을 넉넉히 */
    #bubble{max-width:min(210px,calc(100vw - 28px)) !important;box-sizing:border-box !important}
    #bubble-text{position:relative !important;display:block !important;margin:0 !important;
      line-height:1.4 !important;word-break:keep-all !important;overflow-wrap:anywhere !important;
      text-shadow:none !important}
    #bubble-actions{position:relative !important}
    #bubble-actions:empty{display:none !important}
    /* 카운트다운 말풍선은 작게, 아이콘을 크게 가리지 않게 */
    #bubble.dc198-countdown{max-width:min(168px,calc(100vw - 40px)) !important;
      padding:8px 10px !important;font-size:13px !important;line-height:1.35 !important;
      pointer-events:none !important}
    #bubble.dc198-countdown #bubble-text{font-size:13px !important;line-height:1.35 !important}
    /* 다른 앱으로 나간 동안 검은 화면에 루나만 떠 있지 않게 숨긴다 */
    html.dc198-away #pet,html.dc198-away #bubble,html.dc198-away #guide-pill,
    html.dc198-away #quick-actions{opacity:0 !important;visibility:hidden !important;pointer-events:none !important}
    html.dc198-away body{background:#0e2a2e !important}
    #dc198-limit{margin:10px 0;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.08);
      font-size:13px;line-height:1.45}
  `;
  document.head.appendChild(style);

  function badge() {
    let b = document.getElementById('ver-badge') || document.getElementById('dongchimi-ver');
    if (!b) {
      b = document.createElement('div');
      b.id = 'ver-badge';
      b.style.cssText = 'position:fixed;top:8px;right:10px;z-index:9999;font-size:11px;opacity:.55;pointer-events:none';
      document.body.appendChild(b);
    }
    b.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
    const v = document.getElementById('ver');
    if (v) v.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
  }

  function limitNote() {
    const settings = $('#settings');
    if (!settings || document.getElementById('dc198-limit')) return;
    const note = document.createElement('p');
    note.id = 'dc198-limit';
    note.textContent = LIMIT;
    const head = settings.querySelector('h2, .settings-head, header') || settings.firstElementChild;
    if (head && head.parentNode === settings) head.after(note);
    else settings.prepend(note);
  }

  // 같은 문장이 두 번 겹쳐 들어간 경우 한 번만 남긴다.
  function dedupeText(el) {
    if (!el) return;
    const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t) return;
    const half = Math.floor(t.length / 2);
    if (t.length > 12 && t.slice(0, half).trim() === t.slice(half).trim()) {
      el.textContent = t.slice(0, half).trim();
    }
  }

  const overlap = (a, b) => a.width && b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  };

  let openedExternal = false;

  function tidy() {
    badge();
    limitNote();
    const bubble = $('#bubble');
    const text = $('#bubble-text');
    if (!bubble || !text) return;
    dedupeText(text);
    const isCountdown = /\d+\s*초\s*뒤/.test(text.textContent || '') && /눌러|열게요|열어요/.test(text.textContent || '');
    bubble.classList.toggle('dc198-countdown', isCountdown);
    if (window.__fix248 && document.body.classList.contains('screen-mode')) return;   // v248: 카운트다운 카드 자리는 fix248 고정 시트가 맡는다
    if (!isCountdown || !bubble.classList.contains('show') || !visible(bubble)) return;
    // 카운트다운 말풍선이 아이콘을 가리면 아이콘 위쪽으로 비킨다.
    bubble.style.translate = '';
    const b = bubble.getBoundingClientRect();
    const icons = $$('.app-icon, [data-app], .layout-cell, .folder-cell, #folder-grid button, .dock button')
      .filter(visible);
    let dy = 0;
    for (const el of icons) {
      const r = el.getBoundingClientRect();
      if (overlap(b, r)) dy = Math.min(dy, Math.floor(r.top - b.bottom - 8));
    }
    if (dy && b.top + dy < 64) dy = Math.max(dy, 64 - b.top);
    bubble.style.translate = dy ? `0px ${dy}px` : '';
  }

  function goAway() {
    document.documentElement.classList.add('dc198-away');
    const bubble = $('#bubble');
    if (bubble) bubble.classList.remove('show');
  }
  function comeBack() {
    document.documentElement.classList.remove('dc198-away');
    const bubble = $('#bubble');
    const text = $('#bubble-text');
    if (bubble) { bubble.classList.remove('show'); bubble.style.translate = ''; }
    if (text && openedExternal) {
      // 돌아왔을 때만 한계를 짧게 알리고, 겹친 글자는 지운다.
      text.textContent = LIMIT;
      if (bubble) {
        bubble.classList.add('show');
        setTimeout(() => bubble.classList.remove('show'), 4200);
      }
      openedExternal = false;
    }
    // 루나가 화면 밖에 남아 있으면 안쪽으로 되돌린다.
    const pet = $('#pet');
    if (pet) {
      const r = pet.getBoundingClientRect();
      if (r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) {
        pet.style.left = Math.max(12, innerWidth - 130) + 'px';
        pet.style.top = Math.max(80, innerHeight - 220) + 'px';
      }
    }
    tidy();
  }

  // 앱 아이콘·외부 링크를 누르면 다른 앱으로 나가는 것으로 본다.
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-app], .app-icon, a[href]');
    if (t) {
      const href = t.getAttribute && t.getAttribute('href');
      if (!href || !href.startsWith('#')) openedExternal = true;
    }
    setTimeout(tidy, 50);
  }, true);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) goAway();
    else comeBack();
  });
  window.addEventListener('pagehide', goAway);
  window.addEventListener('pageshow', comeBack);
  window.addEventListener('focus', () => {
    if (document.documentElement.classList.contains('dc198-away')) comeBack();
  });

  const textEl = $('#bubble-text');
  if (textEl && window.MutationObserver) {
    new MutationObserver(() => { dedupeText(textEl); tidy(); })
      .observe(textEl, { childList: true, characterData: true, subtree: true });
  }

  setInterval(tidy, 250);
  tidy();
})();
