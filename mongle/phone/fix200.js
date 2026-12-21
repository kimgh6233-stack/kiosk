// v200: 화면이 바뀌어도 폴더 열린 상태가 남아 루나·알약이 숨고
// 두 번 터치 듣기가 막히던 문제 수정. 실제 폴더 화면이 없으면 상태를 초기화하고,
// 알약은 항상 보이게 하며, 두 번 터치하면 듣기 시작을 확인해 안 되면 안내한다.
(() => {
  const $ = (s) => document.querySelector(s);

  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js?v=200', { updateViaCache: 'none' })
        .then((reg) => reg.update && reg.update()).catch(() => {});
    }
  } catch (e) {}

  const style = document.createElement('style');
  style.textContent = `
    /* 알약 자리 계산이 실패해도 화면 아래 가운데에 반드시 보이게 한다 */
    #guide-pill.dc200-pill-fallback{position:fixed !important;left:50% !important;
      bottom:calc(env(safe-area-inset-bottom,0px) + 92px) !important;top:auto !important;
      transform:translateX(-50%) !important;z-index:9998 !important;
      visibility:visible !important;opacity:1 !important;pointer-events:auto !important}
    html.dc200-show #pet,html.dc200-show #guide-pill{
      visibility:visible !important;opacity:1 !important;pointer-events:auto !important}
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

  function elVisible(el) {
    if (!el || el.hidden) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function realFolderOpen() {
    const ov = $('#folder-overlay');
    if (!ov || ov.hidden) return false;
    const panel = ov.querySelector('.folder-panel');
    return elVisible(ov) && (!panel || elVisible(panel));
  }

  function realOverlayOpen() {
    return ['#settings', '#onboarding', '#download-sheet'].some((s) => elVisible($(s)));
  }

  // 화면 전환·복귀 뒤 실제 폴더 화면은 없는데 상태만 남은 경우를 초기화한다.
  function reconcile() {
    if (document.hidden) return;
    badge();
    const folder = realFolderOpen();
    if (!folder) {
      document.body.classList.remove('folder-open', 'folder-opening', 'sensitive-folder');
      document.documentElement.classList.remove('dc197-folder-open');
      const ov = $('#folder-overlay');
      if (ov && !ov.hidden && !elVisible(ov)) ov.hidden = true;
    }
    const page = $('#page-overlay');
    if (!page || page.hidden || !elVisible(page)) document.body.classList.remove('page-open');
    // 돌아온 화면에서는 다른 앱으로 나간 상태 표시를 남기지 않는다.
    document.documentElement.classList.remove('dc198-away');
    const bubble = $('#bubble');
    if (!bubble || !bubble.classList.contains('show')) document.body.classList.remove('bubble-open');

    const typing = document.body.classList.contains('show-ask') ||
      document.body.classList.contains('typing');
    const show = !folder && !realOverlayOpen() && !typing;
    document.documentElement.classList.toggle('dc200-show', show);

    const pet = $('#pet');
    const pill = $('#guide-pill');
    if (show && pet) {
      const r = pet.getBoundingClientRect();
      if (r.width === 0 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) {
        pet.style.left = Math.max(12, innerWidth - 140) + 'px';
        pet.style.top = Math.max(90, innerHeight - 250) + 'px';
      }
    }
    if (pill) {
      if (!pill.textContent.includes('바로가기')) {
        pill.innerHTML = '<span class="pill-dot" aria-hidden="true"></span>바로가기, 텍스트로 말하기';
      }
      if (show) {
        pill.style.visibility = 'visible';
        pill.style.opacity = '1';
        pill.style.pointerEvents = 'auto';
        const r = pill.getBoundingClientRect();
        const off = r.width === 0 || r.height === 0 || r.right < 8 || r.bottom < 8 ||
          r.left > innerWidth - 8 || r.top > innerHeight - 8;
        pill.classList.toggle('dc200-pill-fallback', off);
      } else {
        pill.classList.remove('dc200-pill-fallback');
      }
    }
  }

  function showGuide(text) {
    const bubble = $('#bubble');
    const bubbleText = $('#bubble-text');
    const state = $('#listen-state');
    if (state) state.textContent = text;
    if (bubble && bubbleText) {
      bubbleText.textContent = text;
      bubble.classList.add('show');
      setTimeout(() => bubble.classList.remove('show'), 5200);
    }
  }

  function listeningNow() {
    const mic = $('#mic');
    const state = ($('#listen-state') || {}).textContent || '';
    return (mic && mic.classList.contains('on')) || /듣고 있어요/.test(state);
  }

  let fallbackRec = null;
  function fallbackListen() {
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Rec) {
      showGuide('이 화면에서는 바로 듣기가 안 돼요. “바로가기, 텍스트로 말하기”를 누르고 키보드 마이크를 눌러 말해 주세요.');
      return;
    }
    if (fallbackRec) return;
    try {
      const rec = new Rec();
      fallbackRec = rec;
      rec.lang = 'ko-KR';
      rec.interimResults = true;
      rec.continuous = false;
      let heard = '';
      showGuide('네! 듣고 있어요. 말씀해 주세요.');
      rec.onresult = (e) => {
        heard = Array.from(e.results).map((r) => r[0] && r[0].transcript || '').join('').trim();
        if (heard) showGuide('듣고 있어요 · “' + heard.slice(0, 40) + '”');
      };
      rec.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          showGuide('마이크가 막혀 있어요. 아이폰 설정에서 Safari 마이크를 허용하거나, “바로가기, 텍스트로 말하기”를 누르고 키보드 마이크로 말해 주세요.');
        }
      };
      rec.onend = () => {
        fallbackRec = null;
        if (heard) {
          const input = $('#ask-input');
          if (input) input.value = heard;
          showGuide('“' + heard.slice(0, 40) + '”라고 들었어요. “바로가기, 텍스트로 말하기”를 눌러 확인하고 보내 주세요.');
        }
      };
      rec.start();
    } catch (e) {
      fallbackRec = null;
      showGuide('마이크를 켜지 못했어요. “바로가기, 텍스트로 말하기”를 누르고 키보드 마이크로 말해 주세요.');
    }
  }

  // 루나를 누르는 순간 먼저 낡은 폴더 상태를 풀어 본체 듣기가 막히지 않게 한다.
  document.addEventListener('pointerdown', (e) => {
    if (e.isTrusted) reconcile();
  }, true);

  let lastTapAt = 0;
  let tapTimer = 0;
  document.addEventListener('pointerup', (e) => {
    if (!e.isTrusted || !(e.target.closest && e.target.closest('#pet'))) return;
    reconcile();
    const now = Date.now();
    if (now - lastTapAt > 520) { lastTapAt = now; return; }
    lastTapAt = 0;
    // 본체 듣기가 시작되는지 확인하고, 안 시작하면 안내와 대체 듣기를 연다.
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => {
      reconcile();
      if (document.hidden || realFolderOpen() || realOverlayOpen() || listeningNow()) return;
      const state = ($('#listen-state') || {}).textContent || '';
      if (/새 버전 확인 중/.test(state)) {
        showGuide('새 버전 확인이 끝나면 바로 들을게요. 잠시 뒤 루나를 두 번 눌러 주세요.');
        return;
      }
      fallbackListen();
    }, 2300);
  }, true);

  ['pageshow', 'focus', 'resize', 'orientationchange', 'hashchange', 'popstate'].forEach((t) =>
    window.addEventListener(t, () => { reconcile(); setTimeout(reconcile, 120); }));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { reconcile(); setTimeout(reconcile, 120); }
  });
  document.addEventListener('click', () => setTimeout(reconcile, 60), true);
  setInterval(reconcile, 300);
  reconcile();
})();
