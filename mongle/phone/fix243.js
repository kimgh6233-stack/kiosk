// v243: 실제 아이폰 제보(2026-12-27 20:20) 제스처 판정 수정.
// 원인: 본체가 pointerdown 순간 무조건 찌르기 반응을 하고, 한 번 터치 뒤
// 쓰담쓰담·밥 주기 메뉴를 열며, 두 번 터치 듣기는 인사 음성 뒤로 늦춰졌다.
// 여기서는 몸 터치를 먼저 받아 이동 거리·경로·시간으로 판정한 뒤에만 반응한다.
// 쓰다듬기=움직이는 터치, 찌르기=짧고 안 움직이는 한 번 터치,
// 밥 주기는 찌르기/한 번 터치로 열지 않는다(말·글·홈센터 길은 그대로),
// 두 번 터치=그 자리에서 바로 듣기 시작. 마이크는 사용자가 두 번 터치했을 때만 켠다.
(() => {
  if (window.__fix243) return; window.__fix243 = true;
  const $ = (s) => document.querySelector(s);

  // 순수 판정 함수(자동 테스트용): 입력은 한 번의 터치 요약이다.
  function classify(g) {
    if (!g) return 'none';
    if (g.duration >= 3800 && g.maxDisp < 14) return 'longpress';
    if (g.path >= 36 && g.maxDisp <= 84) return 'stroke';
    if (g.maxDisp > 84) return 'drag';
    if (g.duration <= 380 && g.maxDisp < 14) return 'tap';
    if (g.path >= 24) return 'stroke';
    return 'tap'; // v246: 가만히 누른 보통 터치가 무반응(hold)이던 구간을 찌르기로
  }
  window.__fix243Classify = classify;

  const style = document.createElement('style');
  style.textContent = `
    #bubble{max-width:min(200px,calc(100vw - 24px)) !important;box-sizing:border-box !important}
    #bubble-text{overflow-wrap:anywhere !important}
    #pet{touch-action:none !important;-webkit-user-select:none;user-select:none}
  `;
  document.head.appendChild(style);

  let bubbleTimer = 0;
  function showBubble(text, ms = 2600) {
    const b = $('#bubble'), bt = $('#bubble-text'), ba = $('#bubble-actions');
    if (!b || !bt) return;
    if (ba) ba.innerHTML = '';
    b.classList.remove('has-actions', 'has-field');
    bt.textContent = text;
    b.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => b.classList.remove('show'), ms);
    clampBubble();
  }
  function setState(text) { const st = $('#listen-state'); if (st) st.textContent = text; }
  function clampBubble() {
    const b = $('#bubble'); if (!b || !b.classList.contains('show')) return;
    if (window.__fix248 && document.body.classList.contains('screen-mode')) return;   // v248: 말풍선 자리는 fix248이 맡는다(인라인 transform 덮어쓰기 금지)
    const r = b.getBoundingClientRect();
    let dx = 0, dy = 0;
    if (r.left < 8) dx = 8 - r.left;
    if (r.right > innerWidth - 8) dx = (innerWidth - 8) - r.right;
    if (r.top < 8) dy = 8 - r.top;
    if (r.bottom > innerHeight - 8) dy = (innerHeight - 8) - r.bottom;
    // v246: 이전 clamp 이동을 지우고 하나만 적용한다(누적 append가 말풍선 튐 원인).
    const baseT = (b.style.transform || '').replace(/\s*translate\(-?\d+px,-?\d+px\)\s*$/, '');
    b.style.transform = (dx || dy) ? baseT + ` translate(${Math.round(dx)}px,${Math.round(dy)}px)` : baseT;
  }
  setInterval(clampBubble, 600);

  // 한 목소리: 한국어 제작 목소리 후보가 있으면 항상 그 목소리로 고정하고,
  // 기기 기본(영어 등) 목소리로 새는 발화를 막는다. 후보가 없으면 말풍선만 쓴다.
  try {
    if ('speechSynthesis' in window && !window.__fix243VoiceGuard) {
      window.__fix243VoiceGuard = true;
      const orig = speechSynthesis.speak.bind(speechSynthesis);
      speechSynthesis.speak = (u) => {
        try {
          const vs = speechSynthesis.getVoices() || [];
          const ko = vs.filter((v) => /^ko/i.test(v.lang || ''));
          if (u && ko.length) {
            if (!u.voice || !/^ko/i.test(u.voice.lang || '')) u.voice = ko[0];
            u.lang = 'ko-KR';
          } else if (u && u.voice && !/^ko/i.test(u.voice.lang || '')) {
            return; // 한국어 목소리가 없는데 기본 목소리로 말하지 않는다
          }
        } catch (e) {}
        orig(u);
      };
    }
  } catch (e) {}

  let rec = null;
  function overlayOpen() {
    return ['#settings', '#onboarding', '#download-sheet', '#folder-overlay']
      .some((s) => { const el = $(s); return el && !el.hidden && getComputedStyle(el).display !== 'none'; });
  }
  function submitHeard(text) {
    const input = $('#ask-input'), form = $('#ask');
    if (!input || !form) return;
    input.value = text;
    showBubble('“' + text.slice(0, 40) + '”라고 들었어요.', 3200);
    setTimeout(() => {
      try { form.requestSubmit(); }
      catch (e) { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }
    }, 60);
  }
  function startListenNow() {
    if (rec || document.hidden || overlayOpen()) return;
    const pet = $('#pet'); if (pet) pet.dataset.face = 'listen';
    showBubble('네! 듣고 있어요. 말씀해 주세요.', 5200);
    setState('네! 듣고 있어요. 말씀해 주세요.');
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Rec) {
      showBubble('이 화면에서는 바로 듣기가 안 돼요. 알약을 눌러 키보드 마이크로 말해 주세요.', 5200);
      setState('마이크 꺼져 있어요 · 알약의 키보드 마이크로 말해 주세요');
      return;
    }
    try {
      rec = new Rec();
      rec.lang = 'ko-KR'; rec.interimResults = true; rec.continuous = false;
      let heard = '', started = false;
      rec.onstart = () => { started = true; const mic = $('#mic'); if (mic) mic.classList.add('on'); };
      rec.onresult = (e) => {
        heard = Array.from(e.results).map((r) => (r[0] && r[0].transcript) || '').join('').trim();
        if (heard) setState('듣고 있어요 · “' + heard.slice(0, 40) + '”');
      };
      rec.onerror = (e) => {
        const err = e && e.error;
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          showBubble('마이크가 막혀 있어요. 아이폰 설정에서 Safari 마이크를 허용하거나, 알약의 키보드 마이크로 말해 주세요.', 6200);
        } else if (!heard && err !== 'aborted') {
          showBubble('잘 못 들었어요. 다시 두 번 눌러 말해 주세요.', 4200);
        }
      };
      rec.onend = () => {
        rec = null;
        const mic = $('#mic'); if (mic) mic.classList.remove('on');
        if (heard) submitHeard(heard);
        else if (started) setState('마이크 꺼져 있어요 · 두 번 누르면 들어요');
      };
      rec.start(); // 두 번 터치한 그 동작 안에서 바로 시작한다(인사 음성 뒤로 미루지 않음)
      setTimeout(() => {
        if (rec && !started) {
          try { rec.abort(); } catch (e) {}
          rec = null;
          showBubble('마이크를 켜지 못했어요. 알약을 눌러 키보드 마이크로 말해 주세요.', 5200);
        }
      }, 2500);
    } catch (e) {
      rec = null;
      showBubble('마이크를 켜지 못했어요. 알약을 눌러 키보드 마이크로 말해 주세요.', 5200);
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rec) { try { rec.abort(); } catch (e) {} rec = null; }
  });

  let cur = null, lastTapAt = 0, tapTimer = 0, strokeShownAt = 0;
  const POKE = ['앗, 간지러워요!', '왜 찔러요?', '히히, 그만요!'];
  let pokeN = 0;

  function onDown(e) {
    if (!e.isTrusted || !(e.target.closest && e.target.closest('#pet'))) return;
    if (overlayOpen() || document.body.classList.contains('folder-open')) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    cur = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY,
            t0: performance.now(), path: 0, maxDisp: 0, longTimer: 0 };
    cur.longTimer = setTimeout(() => {
      if (cur && cur.maxDisp < 14) {
        cur.longFired = true;
        if (window.__fix241 && window.__fix241.openHomeCenter) window.__fix241.openHomeCenter();
        else showBubble('홈센터를 여는 중이에요.', 2000);
      }
    }, 4000);
  }
  function onMove(e) {
    if (!cur || e.pointerId !== cur.id) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    const seg = Math.hypot(e.clientX - cur.lx, e.clientY - cur.ly);
    cur.path += seg; cur.lx = e.clientX; cur.ly = e.clientY;
    cur.maxDisp = Math.max(cur.maxDisp, Math.hypot(e.clientX - cur.x0, e.clientY - cur.y0));
    if (cur.maxDisp >= 14) clearTimeout(cur.longTimer);
    // 움직이는 동안 쓰다듬기로 확정되면 그 자리에서 바로 반응한다(찌르기로 안 간다).
    if (classify({ duration: performance.now() - cur.t0, path: cur.path, maxDisp: cur.maxDisp }) === 'stroke'
        && Date.now() - strokeShownAt > 1800) {
      strokeShownAt = Date.now();
      const pet = $('#pet'); if (pet) pet.dataset.face = 'happy';
      showBubble('쓰담쓰담 고마워요. 💛', 2600);
    }
  }
  function onUp(e) {
    if (!cur || (e.pointerId !== undefined && e.pointerId !== cur.id)) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    const g = { duration: performance.now() - cur.t0, path: cur.path, maxDisp: cur.maxDisp };
    const longFired = cur.longFired;
    clearTimeout(cur.longTimer); cur = null;
    if (longFired) return;
    const kind = classify(g);
    const pet = $('#pet');
    if (kind === 'stroke') {
      lastTapAt = 0; clearTimeout(tapTimer);
      if (pet) pet.dataset.face = 'happy';
      if (Date.now() - strokeShownAt > 600) { strokeShownAt = Date.now(); showBubble('쓰담쓰담 고마워요. 💛', 2600); }
      return;
    }
    if (kind === 'drag') {
      lastTapAt = 0; clearTimeout(tapTimer);
      if (pet) pet.dataset.face = 'surprised';
      showBubble('놔주세요! 놔!', 1800);
      return;
    }
    if (kind !== 'tap') { lastTapAt = 0; return; }
    const now = Date.now();
    if (now - lastTapAt <= 500) {
      lastTapAt = 0; clearTimeout(tapTimer);
      startListenNow(); // 두 번 터치: 즉시 듣기
      return;
    }
    lastTapAt = now;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => {
      lastTapAt = 0;
      pokeN += 1;
      if (pet) pet.dataset.face = pokeN % 3 === 0 ? 'surprised' : 'happy';
      showBubble(POKE[(pokeN - 1) % POKE.length], 1800); // 찌르기 반응만, 밥 주기 메뉴 없음
    }, 520);
  }
  const onCancel = (e) => { if (cur && e.pointerId === cur.id) { clearTimeout(cur.longTimer); cur = null; } };
  for (const [type, fn] of [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onCancel]]) {
    document.addEventListener(type, fn, { capture: true, passive: false });
  }
  document.addEventListener('click', (e) => {
    if (e.isTrusted && e.target.closest && e.target.closest('#pet')) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  window.__fix243 = { classify, version: 243 };
})();
