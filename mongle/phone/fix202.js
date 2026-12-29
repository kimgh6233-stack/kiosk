// v202: 사업 가치 기준 안전 수정.
// 금융·결제·은행·증권 앱은 대파 AI가 카운트다운으로 열지 않는다. 안내만 하고 사용자가 직접 누른다.
// 안내 창은 작게 해 아이콘을 가리지 않고, 루나 크기는 작아지지 않게 유지한다.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const FINANCE = /(금융|은행|뱅크|뱅킹|증권|카드|결제|투자|통장|송금|이체|계좌|잔액|토스|mpop|엠팝|삼성증권|페이|지갑|월렛|티머니|농협|신협|수협|미래에셋|키움|업비트|빗썸|코인원|바이낸스|코인베이스|보험|연금|신한|원큐|우체국|캐피탈|자산운용|홈택스|정부24|삼성생명|교보생명|한화생명|현대해상|메리츠화재|삼성화재|주식|코인|암호화폐|가상자산|대출|적금|예금|청약|펀드|신용|국세청|환전|외환|할부|wallet|bank|payment|securities|finance|invest|trading|crypto|paypal|kb국민|kb페이|kbpay)/i;
  const GUIDE = '금융 앱은 제가 열지 않아요.\n아이콘을 직접 눌러 주세요.';

  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js?v=202', { updateViaCache: 'none' })
        .then((reg) => reg.update && reg.update()).catch(() => {});
    }
  } catch (e) {}

  const style = document.createElement('style');
  style.textContent = `
    /* 루나 크기 유지: 안내 중에도 작아져 보이지 않게 최소 크기를 지킨다 */
    #pet{min-width:104px !important;min-height:104px !important;aspect-ratio:1/1 !important}
    body.show-ask #pet,body.typing #pet{scale:.82 !important}
    /* 카운트다운·금융 안내 창은 작게: 아이콘 줄을 크게 가리지 않는다 */
    #bubble.dc202-small{max-width:min(152px,calc(100vw - 36px)) !important;
      padding:7px 9px !important;font-size:12.5px !important;line-height:1.35 !important;
      box-sizing:border-box !important;pointer-events:none !important}
    #bubble.dc202-small #bubble-text{font-size:12.5px !important;line-height:1.35 !important;
      word-break:keep-all !important}
    #bubble.dc202-small #bubble-actions{margin-top:5px !important}
    #bubble.dc202-small #bubble-actions button{pointer-events:auto !important;
      padding:5px 9px !important;font-size:12px !important;min-height:0 !important}
    #bubble.dc202-finance #bubble-actions{display:none !important}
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
    var _v202 = 'v' + (window.__DONGCHIMI_VERSION__ || 228); if (b.textContent !== _v202) b.textContent = _v202;
    const v = document.getElementById('ver');
    if (v && v.textContent !== _v202) v.textContent = _v202;
  }

  const visible = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.display !== 'none' &&
      cs.visibility !== 'hidden' && cs.opacity !== '0';
  };
  const overlap = (a, b) =>
    a.width && b.width && a.left < b.right && a.right > b.left &&
    a.top < b.bottom && a.bottom > b.top;

  // 안내 창이 아이콘과 겹치면 아이콘 위쪽 빈자리로 비킨다.
  function dodgeIcons(bubble) {
    if (window.__fix248 && document.body.classList.contains('screen-mode')) return;   // v248: 화면 모드 말풍선 자리는 fix248이 맡는다
    bubble.style.translate = '';
    if (!visible(bubble)) return;
    const b = bubble.getBoundingClientRect();
    const icons = $$('.app-icon, [data-app], .layout-cell, .folder-cell, #folder-grid button, .dock button, .home-single')
      .filter(visible);
    let dy = 0;
    for (const el of icons) {
      const r = el.getBoundingClientRect();
      if (overlap(b, r)) dy = Math.min(dy, Math.floor(r.top - b.bottom - 8));
    }
    if (dy && b.top + dy < 56) dy = Math.max(dy, 56 - b.top);
    bubble.style.translate = dy ? `0px ${dy}px` : '';
  }

  let financeGuideUntil = 0;
  let cancelling = false;

  function showFinanceGuide() {
    const bubble = $('#bubble');
    const text = $('#bubble-text');
    if (!bubble || !text) return;
    financeGuideUntil = Date.now() + 4200;
    text.textContent = GUIDE;
    const actions = $('#bubble-actions');
    if (actions) actions.innerHTML = '';
    bubble.classList.add('show', 'dc202-small', 'dc202-finance');
    bubble.classList.remove('counting');
    dodgeIcons(bubble);
    setTimeout(() => {
      if (Date.now() >= financeGuideUntil - 50) {
        bubble.classList.remove('show', 'dc202-finance');
        bubble.style.translate = '';
      }
    }, 4300);
  }

  function guard() {
    badge();
    const bubble = $('#bubble');
    const text = $('#bubble-text');
    if (!bubble || !text) return;
    const t = text.textContent || '';
    const isCountdown = /\d+\s*초\s*뒤/.test(t) && /눌러|열게요|열어요|실행/.test(t);

    if (isCountdown) {
      bubble.classList.add('dc202-small');
      if (FINANCE.test(t)) {
        // 금융 앱 카운트다운은 시작하자마자 취소한다. 열지 않고 안내만 남긴다.
        if (!cancelling) {
          cancelling = true;
          const cancel = $$('#bubble-actions button, #bubble-actions a')
            .find((el) => /취소/.test(el.textContent || ''));
          if (cancel) cancel.click();
          // 취소 안내("취소했어요")가 잠깐 뜬 뒤 금융 안내로 바꾼다.
          setTimeout(() => { cancelling = false; showFinanceGuide(); }, 120);
        }
        return;
      }
      dodgeIcons(bubble);
      return;
    }

    if (Date.now() < financeGuideUntil) {
      if (t !== GUIDE) text.textContent = GUIDE;
      bubble.classList.add('show', 'dc202-small', 'dc202-finance');
      dodgeIcons(bubble);
      return;
    }
    bubble.classList.remove('dc202-finance');
    if (!bubble.classList.contains('counting')) bubble.classList.remove('dc202-small');
  }

  const textEl = $('#bubble-text');
  if (textEl && window.MutationObserver) {
    new MutationObserver(guard)
      .observe(textEl, { childList: true, characterData: true, subtree: true });
  }
  const actionsEl = $('#bubble-actions');
  if (actionsEl && window.MutationObserver) {
    new MutationObserver(guard).observe(actionsEl, { childList: true, subtree: true });
  }
  setInterval(guard, 120);
  guard();
})();
