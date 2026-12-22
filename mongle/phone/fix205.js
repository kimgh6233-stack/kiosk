// v205: 앱을 말하거나 누르면 카운트다운 없이 바로 여는 행위.
// 알려진 안전한 앱은 즉시 열고, 금융·전화·결제 앱은 열지 않고 안내만 한다.
// 열 수 없으면 이유를 안내한다. 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix205) return;
  window.__fix205 = true;

  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js?v=205', { updateViaCache: 'none' })
        .then((reg) => reg.update && reg.update()).catch(() => {});
    }
  } catch (e) {}

  const APPS = [
    { name: '카카오톡', words: ['카카오톡', '카톡', 'kakaotalk'], url: 'kakaotalk://' },
    { name: '인스타그램', words: ['인스타그램', '인스타', 'instagram'], url: 'instagram://', fallback: 'https://www.instagram.com/' },
    { name: '유튜브', words: ['유튜브', '유투브', 'youtube'], url: 'youtube://', fallback: 'https://m.youtube.com/' },
    { name: '네이버 블로그', words: ['네이버블로그', '블로그'], url: 'naverblog://' },
    { name: '네이버', words: ['네이버', 'naver'], url: 'naversearchapp://', fallback: 'https://m.naver.com/' },
    { name: '넷플릭스', words: ['넷플릭스', '넷플', 'netflix'], url: 'nflx://', fallback: 'https://www.netflix.com/' },
    { name: 'Chrome', words: ['chrome', '크롬'], url: 'googlechrome://', fallback: 'https://www.google.com/' },
    { name: '사진', words: ['사진', '갤러리', '사진첩', '앨범', 'photos'], url: 'photos-redirect://' },
    { name: '캘린더', words: ['캘린더', '달력', '일정', 'calendar'], url: 'calshow://' },
    { name: '메모', words: ['메모', '노트', 'notes'], url: 'mobilenotes://' },
    { name: '지도', words: ['지도', '애플지도', 'maps'], url: 'maps://' },
    { name: '음악', words: ['음악', '애플뮤직', 'music'], url: 'music://' },
    { name: '메일', words: ['메일', '이메일', 'mail'], url: 'message://' },
    { name: 'App Store', words: ['appstore', '앱스토어'], url: 'itms-apps://' },
    { name: '단축어', words: ['단축어', 'shortcuts'], url: 'shortcuts://' },
  ];
  const DANGER = /(금융|은행|뱅크|뱅킹|증권|카드|결제|투자|통장|송금|이체|계좌|잔액|토스|mpop|엠팝|삼성증권|페이|지갑|월렛|티머니|농협|신협|수협|미래에셋|키움|업비트|빗썸|코인원|바이낸스|코인베이스|보험|연금|신한|원큐|우체국|캐피탈|자산운용|홈택스|정부24|주식|코인|암호화폐|가상자산|대출|적금|예금|청약|펀드|신용|국세청|환전|외환|할부|wallet|bank|payment|securities|finance|invest|trading|crypto|paypal|kb국민|kb페이|kbpay|전화|통화|phone)/i;
  const norm = (s) => String(s || '').toLowerCase().replace(/[\s.·_-]/g, '');
  const byWord = new Map();
  APPS.forEach((app) => app.words.forEach((w) => byWord.set(norm(w), app)));

  const style = document.createElement('style');
  style.textContent = `
    #default-home button:active,.library-large-app:active,.library-expanded-app:active,
    .folder-item:active,.side-dock-folder:active{transform:scale(.92) !important;transition:transform 120ms ease-out !important}
    .dc205-ripple{position:fixed;z-index:9997;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;
      border:3px solid rgba(255,255,255,.95);box-shadow:0 0 0 2px rgba(20,90,80,.45);pointer-events:none;
      animation:dc205-ripple 520ms ease-out forwards}
    @keyframes dc205-ripple{to{transform:scale(3.4);opacity:0}}
    #bubble.dc205-opening{max-width:min(190px,calc(100vw - 32px)) !important;pointer-events:none !important}
    #bubble.dc205-opening #bubble-actions button{pointer-events:auto !important}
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
  badge();
  setInterval(badge, 1000);

  function showBubble(text, actions) {
    const bubble = document.getElementById('bubble');
    const bubbleText = document.getElementById('bubble-text');
    const bubbleActions = document.getElementById('bubble-actions');
    if (!bubble || !bubbleText) return;
    bubble.classList.add('show', 'dc205-opening');
    bubble.classList.remove('counting', 'dc202-finance');
    bubble.style.visibility = 'visible';
    bubble.style.opacity = '1';
    bubbleText.textContent = text;
    if (bubbleActions) {
      bubbleActions.innerHTML = '';
      (actions || []).forEach((a) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = a.label;
        if (a.primary) btn.className = 'primary';
        btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); a.run(); });
        bubbleActions.appendChild(btn);
      });
    }
    clearTimeout(showBubble.timer);
    showBubble.timer = setTimeout(() => {
      bubble.classList.remove('show', 'dc205-opening');
    }, actions && actions.length ? 9000 : 3200);
  }

  function ripple(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const r = document.createElement('span');
    r.className = 'dc205-ripple';
    r.style.left = x + 'px';
    r.style.top = y + 'px';
    document.body.appendChild(r);
    setTimeout(() => r.remove(), 560);
    if (navigator.vibrate) navigator.vibrate(12);
  }

  let openingAt = 0;
  function openApp(app, point) {
    if (!app || Date.now() - openingAt < 700) return;
    openingAt = Date.now();
    if (point) ripple(point.x, point.y);
    showBubble(`${app.name} 여는 중이에요.`);
    try { speechSynthesis.cancel(); } catch (e) {}
    let left = document.hidden;
    const onVis = () => { if (document.hidden) left = true; };
    document.addEventListener('visibilitychange', onVis);
    try {
      window.location.href = app.url;
    } catch (e) {
      document.removeEventListener('visibilitychange', onVis);
      showBubble(`${app.name}을 바로 열지 못했어요.\n아이폰이 이 앱 열기를 막았거나 앱이 설치되어 있지 않을 수 있어요. 실제 홈 화면에서 아이콘을 직접 눌러 주세요.`,
        [{ label: '닫기', primary: true, run: hideBubble }]);
      return;
    }
    setTimeout(() => {
      document.removeEventListener('visibilitychange', onVis);
      if (left || document.hidden) return;
      if (app.fallback) {
        showBubble(`${app.name} 앱이 바로 열리지 않아 웹으로 열게요.`);
        window.location.href = app.fallback;
        return;
      }
      showBubble(`${app.name}이 바로 열리지 않았어요.\n앱이 설치되어 있지 않거나 아이폰이 웹앱에서 여는 것을 막았을 수 있어요. 실제 홈 화면에서 아이콘을 직접 눌러 주세요.`,
        [{ label: '닫기', primary: true, run: hideBubble }]);
    }, 1800);
  }

  function hideBubble() {
    const bubble = document.getElementById('bubble');
    if (bubble) bubble.classList.remove('show', 'dc205-opening', 'counting');
  }

  function guideDanger(name) {
    try { speechSynthesis.cancel(); } catch (e) {}
    showBubble(`${name || '금융·전화·결제 앱'}은 제가 열지 않아요.\n아이콘을 직접 눌러 주세요.`,
      [{ label: '닫기', primary: true, run: hideBubble }]);
  }

  function findAppInText(text) {
    const t = norm(text);
    const words = [...byWord.keys()].sort((a, b) => b.length - a.length);
    for (const w of words) {
      if (t === w || t.startsWith(w) || t.includes(w)) return byWord.get(w);
    }
    return null;
  }

  function cleanCommand(text) {
    return String(text || '')
      .replace(/^(루나야|루나|은리야|은리|몽글아|몽글이|동치미야|동치미)\s*/i, '')
      .replace(/\s*(앱|어플)?\s*(좀\s*)?(열어|켜|실행|틀어|눌러|들어가)\S*\s*$/i, '')
      .replace(/\s*(앱|어플)$/i, '')
      .trim();
  }

  // 글 명령: 알려진 앱이면 본체 카운트다운으로 가지 않고 바로 연다.
  document.addEventListener('submit', (e) => {
    if (!e.isTrusted) return;
    const form = e.target.closest && e.target.closest('#ask');
    if (!form) return;
    const input = document.getElementById('ask-input');
    const text = input ? input.value.trim() : '';
    if (!/(열어|켜|실행|틀어|눌러|들어가)/.test(text) && !byWord.has(norm(cleanCommand(text)))) return;
    const name = cleanCommand(text);
    if (DANGER.test(name)) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (input) input.value = '';
      guideDanger(name);
      return;
    }
    const app = byWord.get(norm(name)) || findAppInText(name);
    if (!app) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (input) { input.value = ''; input.blur(); }
    document.body.classList.remove('show-ask', 'typing');
    openApp(app);
  }, true);

  // 아이콘 누르기: 알려진 앱이면 누르는 즉시 여는 행위를 보여 주고 바로 연다.
  document.addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    const el = e.target.closest && e.target.closest(
      '#default-home [data-default-app], .library-large-app, .library-expanded-app, .folder-item'
    );
    if (!el) return;
    const rawName = (el.getAttribute('data-default-app') || el.getAttribute('aria-label') || '').trim();
    if (!rawName || rawName === '자리' || rawName === '앱 열기' || rawName === '폴더' || rawName === '동치미') return;
    const rect = el.getBoundingClientRect();
    const point = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    if (DANGER.test(rawName)) {
      e.preventDefault(); e.stopImmediatePropagation();
      ripple(point.x, point.y);
      guideDanger(rawName);
      return;
    }
    const app = byWord.get(norm(rawName)) || findAppInText(rawName);
    if (!app) return;
    e.preventDefault(); e.stopImmediatePropagation();
    openApp(app, point);
  }, true);

  // 음성 명령 등 본체가 카운트다운을 띄우면, 알려진 앱은 취소하고 바로 연다.
  // 금융·전화·결제는 카운트다운을 취소하고 안내만 한다.
  let handlingCountdown = '';
  function handleCountdown() {
    const bubble = document.getElementById('bubble');
    const bubbleText = document.getElementById('bubble-text');
    if (!bubble || !bubbleText || !bubble.classList.contains('counting')) return;
    const text = (bubbleText.textContent || '').trim();
    if (!/초\s*뒤에/.test(text) || handlingCountdown === text) return;
    const label = text.replace(/^\d+\s*초\s*뒤에\s*/, '').replace(/\n.*$/s, '').trim();
    const isAppOpen = /(열게요|누를게요|실행할게요)/.test(label);
    if (!isAppOpen) return;
    handlingCountdown = text;
    setTimeout(() => { handlingCountdown = ''; }, 1200);
    const cancelBtn = [...document.querySelectorAll('#bubble-actions button')]
      .find((b) => /지금 취소/.test(b.textContent || ''));
    if (DANGER.test(label)) {
      if (cancelBtn) cancelBtn.click();
      setTimeout(() => guideDanger(label.replace(/을?\s*(열게요|누를게요|실행할게요).*$/, '')), 60);
      return;
    }
    const app = findAppInText(label);
    if (!app) return;
    if (cancelBtn) cancelBtn.click();
    setTimeout(() => openApp(app), 60);
  }
  // v237: body 전체를 감시하면 화면의 모든 변경(매 프레임 몸 style 포함)마다 setTimeout(0)이 쌓여 렉을 냈다.
  // handleCountdown이 읽는 말풍선(#bubble) 안만 감시한다.
  new MutationObserver(() => setTimeout(handleCountdown, 0))
    .observe(document.getElementById('bubble') || document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
  setInterval(handleCountdown, 350);
})();
