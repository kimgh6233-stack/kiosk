// v201: 사용자 불편 전수 점검 보완.
// 가리기·겹침, 입력 중 방해, 알약 사라짐, 화면 전환 후 상태, 설명 부족,
// 음성 일관성, 형태 찌그러짐을 한 번에 정리한다. 실제 기기 확인 전 완료가 아니다.
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js?v=201', { updateViaCache: 'none' })
        .then((reg) => reg.update && reg.update()).catch(() => {});
    }
  } catch (e) {}

  const style = document.createElement('style');
  style.textContent = `
    /* 형태 유지: 가로·세로 비율 고정, 그림은 잘리지 않고 안에 맞춘다 */
    #pet{aspect-ratio:1/1 !important;touch-action:none !important;
      -webkit-tap-highlight-color:transparent}
    #flip,#hop{width:100% !important;height:100% !important}
    #hop img,#hop svg{width:100% !important;height:100% !important;object-fit:contain !important}
    /* 말풍선은 아이콘·버튼 터치를 막지 않는다. 버튼이 있을 때만 그 버튼을 누를 수 있다 */
    #bubble{pointer-events:none !important;max-width:min(216px,calc(100vw - 24px)) !important;
      box-sizing:border-box !important}
    #bubble-actions button,#bubble-actions a{pointer-events:auto !important}
    /* 입력 중에는 말풍선이 입력칸을 가리지 않고, 루나는 작아져 비킨다 */
    body.show-ask #bubble,body.typing #bubble{opacity:0 !important;visibility:hidden !important}
    body.show-ask #pet,body.typing #pet{scale:.72;transform-origin:50% 100%}
    /* 아이폰에서 입력칸을 누를 때 화면이 확대되지 않게 */
    #ask-input{font-size:16px !important}
    #ask{z-index:70 !important}
    #quick-actions{z-index:69 !important}
    #guide-pill{z-index:68 !important;touch-action:manipulation;
      -webkit-tap-highlight-color:transparent;white-space:nowrap}
    /* 설정이 열리면 뒤 화면이 같이 스크롤되지 않게 */
    body.settings-open{overflow:hidden !important}
    @media (prefers-reduced-motion:reduce){
      #pet,#flip,#hop{transition:none !important;animation:none !important}
    }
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
    var _v201 = 'v' + (window.__DONGCHIMI_VERSION__ || 228); if (b.textContent !== _v201) b.textContent = _v201;
    const v = document.getElementById('ver');
    if (v && v.textContent !== _v201) v.textContent = _v201;
  }

  const visible = (el) => {
    if (!el || el.hidden) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const overlap = (a, b) => a.width && b.width && a.left < b.right && a.right > b.left &&
    a.top < b.bottom && a.bottom > b.top;
  const typing = () => document.body.classList.contains('show-ask') ||
    document.body.classList.contains('typing') ||
    (document.activeElement && document.activeElement.id === 'ask-input');
  const folderOpen = () => {
    const ov = $('#folder-overlay');
    return !!(ov && visible(ov) && visible(ov.querySelector('.folder-panel') || ov));
  };
  const overlayOpen = () => ['#settings.open', '#onboarding', '#download-sheet']
    .some((s) => visible($(s)));

  let lastMoveAt = 0;
  function tidy() {
    if (document.hidden) return;
    badge();
    const pet = $('#pet');
    const pill = $('#guide-pill');
    const folder = folderOpen();
    const overlay = overlayOpen();
    const isTyping = typing();

    // 화면 전환 뒤 낡은 상태가 남으면 풀어 준다.
    if (!folder) {
      document.body.classList.remove('folder-open', 'folder-opening', 'sensitive-folder');
      document.documentElement.classList.remove('dc197-folder-open');
    }
    document.documentElement.classList.remove('dc198-away');

    // 알약은 폴더·설정·입력 중이 아니면 항상 보이게 한다.
    if (pill) {
      if (!pill.textContent.includes('바로가기')) {
        pill.innerHTML = '<span class="pill-dot" aria-hidden="true"></span>바로가기, 텍스트로 말하기';
      }
      const showPill = !folder && !overlay && !isTyping;
      if (showPill) {
        pill.style.visibility = 'visible';
        pill.style.opacity = '1';
        pill.style.pointerEvents = 'auto';
        const r = pill.getBoundingClientRect();
        const off = r.width === 0 || r.right < 8 || r.bottom < 8 ||
          r.left > innerWidth - 8 || r.top > innerHeight - 8;
        pill.classList.toggle('dc200-pill-fallback', off);
      }
    }

    if (!pet || folder || overlay) return;
    if (document.body.classList.contains('dc197-dragging')) return;

    // 루나가 화면 밖에 있으면 안쪽으로 되돌리고, 입력·빠른 기능을 가리면 가장자리로 비킨다.
    const r = pet.getBoundingClientRect();
    const now = Date.now();
    const blockers = ['#ask', '#quick-actions'].map($).filter(visible);
    const blocking = blockers.some((el) => overlap(r, el.getBoundingClientRect()));
    const offscreen = r.right < 4 || r.bottom < 4 || r.left > innerWidth - 4 || r.top > innerHeight - 4;
    if ((offscreen || blocking) && now - lastMoveAt > 900) {
      lastMoveAt = now;
      const w = Math.max(84, r.width || 96);
      const left = r.left + r.width / 2 < innerWidth / 2 ? 10 : Math.max(10, innerWidth - w - 10);
      const ask = $('#ask');
      const askTop = ask && visible(ask) ? ask.getBoundingClientRect().top : innerHeight;
      const top = Math.max(76, Math.min(innerHeight - w - 120, askTop - w - 64));
      pet.style.left = left + 'px';
      pet.style.top = top + 'px';
    }

    // 말풍선이 알약·입력·독을 가리면 위로 비킨다.
    const bubble = $('#bubble');
    if (bubble && bubble.classList.contains('show') && visible(bubble) && !isTyping
        && !(window.__fix248 && document.body.classList.contains('screen-mode'))) {   // v248: 화면 모드 말풍선 자리는 fix248이 맡는다
      bubble.style.translate = '';
      const b = bubble.getBoundingClientRect();
      let dy = 0;
      const obstacles = [pill, $('#ask'), $('#quick-actions'),
        ...$$('.dock, #dock, [aria-label="검색"]')].filter(visible);
      for (const el of obstacles) {
        const o = el.getBoundingClientRect();
        if (overlap(b, o)) dy = Math.min(dy, Math.floor(o.top - b.bottom - 10));
      }
      if (dy && b.top + dy < 56) dy = Math.max(dy, 56 - b.top);
      bubble.style.translate = dy ? `0px ${dy}px` : '';
    }
  }

  // 같은 목소리·같은 높낮이로 말하고, 같은 문장을 겹쳐 말하지 않는다.
  try {
    const synth = window.speechSynthesis;
    if (synth && synth.speak && !synth.__dongchimiVoice201) {
      const prevSpeak = synth.speak.bind(synth);
      let lastText = '';
      let lastAt = 0;
      synth.speak = (utterance) => {
        if (utterance) {
          const text = String(utterance.text || '').trim();
          const now = Date.now();
          if (text && text === lastText && now - lastAt < 1600) return;
          lastText = text;
          lastAt = now;
          utterance.pitch = 1.12;
          utterance.rate = 1.02;
          if (!utterance.lang) utterance.lang = 'ko-KR';
        }
        return prevSpeak(utterance);
      };
      synth.__dongchimiVoice201 = true;
    }
  } catch (e) {}

  // 두 번 터치하면 듣기 시작을 바로 알려 준다(본체·대체 듣기는 기존 수정이 맡는다).
  let lastTapAt = 0;
  document.addEventListener('pointerup', (e) => {
    if (!e.isTrusted || !(e.target.closest && e.target.closest('#pet'))) return;
    const now = Date.now();
    if (now - lastTapAt > 520) { lastTapAt = now; return; }
    lastTapAt = 0;
    const state = $('#listen-state');
    if (state && !/듣고 있어요/.test(state.textContent || '')) {
      state.textContent = '네! 듣고 있어요. 말씀해 주세요.';
    }
  }, true);

  // 처음 한 번만 사용법을 짧게 알려 준다.
  setTimeout(() => {
    try {
      if (localStorage.getItem('dongchimi-guide-201')) return;
      if (document.hidden || folderOpen() || overlayOpen() || typing()) return;
      const bubble = $('#bubble');
      const text = $('#bubble-text');
      if (!bubble || !text || bubble.classList.contains('show')) return;
      text.textContent = '저를 두 번 누르면 듣고, 아래 알약으로 글자로 말해요. 4초 꾹 누르면 설정이에요.';
      bubble.classList.add('show');
      localStorage.setItem('dongchimi-guide-201', '1');
      setTimeout(() => bubble.classList.remove('show'), 5600);
    } catch (e) {}
  }, 1400);

  ['pageshow', 'focus', 'resize', 'orientationchange', 'hashchange', 'popstate']
    .forEach((t) => window.addEventListener(t, () => { tidy(); setTimeout(tidy, 150); }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tidy(); });
  document.addEventListener('click', () => setTimeout(tidy, 60), true);
  setInterval(tidy, 500);
  tidy();
})();
