// v245: 영상 검토 반영(음성으로 들은 이름·노래를 바로 가로채 즉시 대답·재생, 렉 완화, 이름표 겹침 수정).
// v244: 이름 부르면 "네!" 대답+듣기 준비, 노래 틀어 주기(합법 재생 경로만).
// 마이크 기본 꺼짐 유지: 이름 호출은 홈센터에서 켠 동안에만 듣는다.
// 노래는 유튜브 임베드(확인된 재생 목록) 또는 유튜브 검색으로만 연다.
// 저작권 음원을 다운로드·복제하지 않는다. 실제 아이폰 확인 전 완료가 아니다.
(() => {
  const BASE_NAMES = ['루나', '무파', '딸기', '아이리', '유결', '은리', '동치미', '몽글이', '몽글'];
  const KNOWN = [
    { match: /비긴\s*어게인|begin\s*again/i, id: 'O_0jxNcfNV0', title: '비긴어게인 노래 모음' },
    { match: /눈\s*오는|눈\s*올|겨울/, id: 'oSvGgs61GAg', title: '눈 오는 날 듣기 좋은 겨울 노래' },
  ];

  function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function stripName(raw, custom) {
    let s = clean(raw);
    const names = [];
    if (custom) names.push(clean(custom));
    names.push(...BASE_NAMES);
    for (const n of names) {
      for (const call of [n + '야', n + '아', n]) {
        if (s === call) return { called: n, rest: '' };
        if (s.startsWith(call + ' ') || s.startsWith(call + ',') || s.startsWith(call + '!')) {
          return { called: n, rest: clean(s.slice(call.length).replace(/^[\s,!]+/, '')) };
        }
      }
    }
    return { called: '', rest: s };
  }
  function parse(raw, custom) {
    const { called, rest } = stripName(raw, custom);
    const t = rest.replace(/[.!?~]+$/, '').trim();
    if (called && !t) return { kind: 'name', called };
    if (/^(나\s*)?집에\s*(왔어|도착했어|왔어요|도착했어요)$/.test(t) || /^집\s*도착$/.test(t)) {
      return { kind: 'home', called };
    }
    if (/(노래|음악|OST|오에스티)/i.test(t) && /(멈춰|꺼\s*줘|꺼줘|그만|중지|끄)/.test(t)) {
      return { kind: 'stop', called };
    }
    if (/^(멈춰|그만\s*틀어|노래\s*꺼)/.test(t)) return { kind: 'stop', called };
    const musicVerb = /(틀어|재생해|재생|들려|켜\s*줘|켜줘)/.test(t);
    const musicWord = /(노래|음악|OST|오에스티|플레이리스트)/i.test(t);
    if (/앱\s*(열어|켜)/.test(t)) return { kind: 'other', called, rest: t };
    if (musicVerb && (musicWord || /비긴\s*어게인|눈\s*오는/.test(t))) {
      let query = t
        .replace(/(좀|제발|나한테|저한테|우리)/g, ' ')
        .replace(/(틀어\s*줘|틀어줘|틀어\s*주세요|틀어|재생해\s*줘|재생해줘|재생|들려\s*줘|들려줘|켜\s*줘|켜줘)/g, ' ')
        .replace(/\s+/g, ' ').trim();
      if (!query) query = '듣기 좋은 노래';
      const known = KNOWN.find((k) => k.match.test(query)) || null;
      return { kind: 'music', called, query, knownId: known ? known.id : '', knownTitle: known ? known.title : '' };
    }
    return { kind: 'other', called, rest: t };
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { parse, stripName }; return; }
  if (window.__fix244) return; window.__fix244 = true;
  const $ = (s) => document.querySelector(s);

  const style = document.createElement('style');
  style.textContent = `
    #dc244-player{position:fixed;left:12px;right:12px;bottom:calc(118px + env(safe-area-inset-bottom));z-index:66;
      max-width:420px;margin:0 auto;background:rgba(20,24,38,.94);color:#fff;border:1px solid rgba(255,255,255,.25);
      border-radius:16px;padding:10px;box-shadow:0 10px 30px rgba(0,0,0,.35)}
    #dc244-player[hidden]{display:none !important}
    #dc244-player .dc244-head{display:flex;align-items:center;gap:8px;margin-bottom:8px}
    #dc244-player .dc244-title{flex:1;min-width:0;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #dc244-player button,#dc244-player a.dc244-open{min-height:38px;padding:7px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.35);
      background:rgba(255,255,255,.12);color:#fff;font-size:13px;font-weight:700;text-decoration:none;display:inline-flex;align-items:center}
    #dc244-player iframe{width:100%;height:170px;border:0;border-radius:10px;background:#000}
    #dc244-player .dc244-note{font-size:12px;opacity:.85;margin-top:7px}
    #listen-state.dc244-listening{outline:2px solid #ffb020 !important;font-weight:800 !important}
    /* v245 렉 완화·겹침 수정: 무거운 흐림 효과 제거, 이름표는 상단 바 아래로 */
    #bubble,#listen-state,#dc-nameplate,#guide-pill{backdrop-filter:none !important;-webkit-backdrop-filter:none !important}
    #dc-nameplate{top:calc(env(safe-area-inset-top) + 56px) !important}
    #listen-state{top:calc(env(safe-area-inset-top) + 8px) !important}
    #pet{will-change:transform}
    body.dc245-playing #bubble{box-shadow:none !important}
  `;
  document.head.appendChild(style);

  let bubbleTimer = 0;
  function showBubble(text, actions, ms = 5200) {
    const b = $('#bubble'), bt = $('#bubble-text'), ba = $('#bubble-actions');
    if (!b || !bt) return;
    bt.textContent = text;
    b.classList.add('show');
    b.classList.toggle('has-actions', !!(actions && actions.length));
    if (ba) {
      ba.innerHTML = '';
      (actions || []).forEach((a) => {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.textContent = a.label;
        if (a.primary) btn.className = 'primary';
        btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (a.run) a.run(); });
        ba.appendChild(btn);
      });
    }
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => b.classList.remove('show'), ms);
  }
  function setState(text, listening) {
    const st = $('#listen-state');
    if (st) { st.textContent = text; st.classList.toggle('dc244-listening', !!listening); }
    const mic = $('#mic');
    if (mic) mic.classList.toggle('on', !!listening);
  }
  function speechMode() {
    try { return localStorage.getItem('dongchimi-speech-mode') || 'both'; } catch (e) { return 'both'; }
  }
  function speak(text) {
    if (speechMode() === 'bubble') return; // 말풍선만 방식이면 소리 내지 않는다
    try {
      if (!('speechSynthesis' in window)) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; u.rate = 1.02; u.pitch = 1.12; u.volume = 0.9;
      const ko = (speechSynthesis.getVoices() || []).filter((v) => /^ko/i.test(v.lang || ''));
      if (ko.length) u.voice = ko[0];
      speechSynthesis.speak(u); // fix243 한 목소리 가드가 한국어 목소리로 고정한다
    } catch (e) {}
  }
  function respond(text, actions, ms) { showBubble(text, actions, ms); speak(text); }
  function customName() {
    const el = $('#pet-name');
    return el && el.value ? el.value.trim() : '';
  }
  function wakeOn() { const w = $('#wake'); return !!(w && w.checked); }

  // 이름 호출 듣는 중 표시: 홈센터에서 켠 동안에만 분명히 보여 준다.
  function syncWakeIndicator(announce) {
    if (wakeOn()) {
      setState('이름 부르면 대답해요 · 듣는 중이에요', true);
      if (announce) respond('네! 이름 부르면 대답할게요. 듣고 있어요.');
    } else {
      setState('마이크 꺼져 있어요 · 두 번 누르거나 홈센터에서 이름 부르면 듣기를 켜 주세요', false);
      if (announce) showBubble('이름 부르면 듣기를 껐어요. 마이크도 꺼졌어요.');
    }
  }
  const wakeEl = $('#wake');
  if (wakeEl) wakeEl.addEventListener('change', () => {
    // v251: 음성 인식을 지원하지 않는 브라우저에서는 본체(app.js)가 정직한 안내를 띄운다. 여기서 "듣고 있어요"라고 하지 않는다.
    if (wakeEl.checked && !(window.SpeechRecognition || window.webkitSpeechRecognition)) return;
    syncWakeIndicator(true);
  });

  function answerName() {
    const pet = $('#pet'); if (pet) pet.dataset.face = 'listen';
    respond('네! 말씀하세요.');
    setState('네! 듣고 있어요. 말씀해 주세요.', true);
    if (!wakeOn()) {
      // 이름 호출이 꺼져 있으면, 방금 부른 이 한 번만 듣기 준비를 연다.
      // v246 수정: mic.click() 합성 클릭은 app.js 마이크 버튼의 isTrusted 가드에 막혀서,
      //             app.js가 내준 한 번 듣기 입구(__dongchimiListenOnce)를 직접 부른다.
      setTimeout(() => {
        if (document.hidden) return;
        if (typeof window.__dongchimiListenOnce === 'function') window.__dongchimiListenOnce();
      }, 750);
    }
  }

  let playerEl = null;
  function ensurePlayer() {
    if (playerEl) return playerEl;
    playerEl = document.createElement('section');
    playerEl.id = 'dc244-player';
    playerEl.hidden = true;
    playerEl.setAttribute('aria-label', '노래 재생');
    document.body.appendChild(playerEl);
    return playerEl;
  }
  function stopMusic(announce) {
    if (playerEl) { playerEl.innerHTML = ''; playerEl.hidden = true; }
    if (announce) respond('노래를 멈췄어요.');
  }
  function playKnown(id, title) {
    const box = ensurePlayer();
    box.innerHTML = '';
    const head = document.createElement('div'); head.className = 'dc244-head';
    const t = document.createElement('div'); t.className = 'dc244-title'; t.textContent = '🎵 ' + title;
    const stop = document.createElement('button'); stop.type = 'button'; stop.textContent = '멈추기';
    stop.addEventListener('click', () => stopMusic(true));
    head.append(t, stop);
    const frame = document.createElement('iframe');
    frame.title = title;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) +
      '?autoplay=1&playsinline=1&rel=0&enablejsapi=1';
    frame.addEventListener('load', () => {
      // 작은 볼륨으로 시작한다(유튜브 플레이어 명령).
      [300, 900, 1800].forEach((ms) => setTimeout(() => {
        try {
          frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'setVolume', args: [25] }), '*');
          frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*');
        } catch (e) {}
      }, ms));
    });
    const note = document.createElement('div'); note.className = 'dc244-note';
    note.textContent = '작은 볼륨으로 틀었어요. 소리가 안 나면 재생 버튼을 한 번 눌러 주세요.';
    box.append(head, frame, note);
    box.hidden = false;
    const pet = $('#pet'); if (pet) pet.dataset.face = 'happy';
    respond(title + ' 틀어 드릴게요.');
  }
  function searchMusic(query) {
    const box = ensurePlayer();
    box.innerHTML = '';
    const head = document.createElement('div'); head.className = 'dc244-head';
    const t = document.createElement('div'); t.className = 'dc244-title'; t.textContent = '🎵 ' + query;
    const stop = document.createElement('button'); stop.type = 'button'; stop.textContent = '닫기';
    stop.addEventListener('click', () => stopMusic(false));
    head.append(t, stop);
    const open = document.createElement('a');
    open.className = 'dc244-open';
    open.textContent = '유튜브에서 재생하기';
    open.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(query);
    open.target = '_blank'; open.rel = 'noopener noreferrer';
    const note = document.createElement('div'); note.className = 'dc244-note';
    note.textContent = '유튜브에서 찾아 드렸어요. 재생 버튼을 누르면 노래가 나와요.';
    box.append(head, open, note);
    box.hidden = false;
    respond('유튜브에서 ' + query + ' 찾아 드릴게요.');
  }
  function playMusic(p) {
    if (p.knownId) playKnown(p.knownId, p.knownTitle || p.query);
    else searchMusic(p.query);
  }
  function askHomeSong() {
    const pet = $('#pet'); if (pet) pet.dataset.face = 'happy';
    respond('고생하셨어요. 노래 틀어 드릴까요?', [
      { label: '노래 틀어 줘', primary: true, run: () => playMusic(parse('눈 오는 날 듣기 좋은 노래 틀어 줘')) },
      { label: '괜찮아요', run: () => showBubble('네, 쉬세요. 필요하면 이름 불러 주세요.') },
    ], 9000);
  }

  document.addEventListener('submit', (e) => {
    const form = e.target.closest && e.target.closest('#ask');
    if (!form) return;
    const input = $('#ask-input');
    const text = input ? input.value.trim() : '';
    if (!text) return;
    const p = parse(text, customName());
    if (p.kind === 'other') return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    if (input) { input.value = ''; input.blur(); }
    document.body.classList.remove('show-ask', 'typing');
    if (p.kind === 'name') answerName();
    else if (p.kind === 'home') askHomeSong();
    else if (p.kind === 'stop') stopMusic(true);
    else if (p.kind === 'music') playMusic(p);
  }, true);

  // v245: 음성 명령은 입력 폼을 거치지 않으므로, 들은 말이 표시되는 즉시 가로챈다.
  // 이름만 들리면 앱 본체가 끝나기를 기다리지 않고 바로 "네!" 대답하고,
  // 노래 요청은 생각·검색 카드를 거치지 않고 바로 재생 경로로 간다.
  let lastHeardKey = '', lastHeardAt = 0, musicActedAt = 0;
  function actHeard(raw) {
    const text = clean(raw).replace(/^[“"]|[”"]$/g, '');
    if (!text || text.length > 60) return;
    const p = parse(text, customName());
    if (p.kind === 'other') return;
    const key = p.kind + ':' + text;
    if (key === lastHeardKey && Date.now() - lastHeardAt < 5000) return;
    lastHeardKey = key; lastHeardAt = Date.now();
    if (p.kind === 'name') answerName();
    else if (p.kind === 'home') askHomeSong();
    else if (p.kind === 'stop') stopMusic(true);
    else if (p.kind === 'music') {
      musicActedAt = Date.now();
      document.body.classList.add('dc245-playing');
      playMusic(p);
    }
  }
  let lastListenText = '';
  const heardObserver = new MutationObserver(() => {
    const st = $('#listen-state');
    const curText = st ? (st.textContent || '') : '';
    // v246: 말풍선만 바뀐 경우 옛 들린 말을 다시 실행하지 않는다.
    if (curText !== lastListenText) {
      lastListenText = curText;
      const m = curText.match(/[“"](.+?)[”"]/);
      // v251: 이름 호출 안내("유결" 하고 불러 주세요)는 사용자가 부른 것이 아니다 — 이름·노래 가로채기에서 뺀다.
      if (m && !/불러 주세요|계속 듣고 있어요/.test(curText)) actHeard(m[1]);
    }
    // 노래를 이미 틀었는데 본체가 생각·검색 카드를 띄우면 재생 안내로 되돌린다.
    if (musicActedAt && Date.now() - musicActedAt < 9000) {
      const bt = $('#bubble-text');
      if (bt && /잠깐 생각|검색 결과|찾아볼게요/.test(bt.textContent || '')) {
        bt.textContent = '노래 틀어 드렸어요. 멈추려면 멈추기 버튼을 눌러 주세요.';
      }
    }
  });
  const listenEl = $('#listen-state'), bubbleEl = $('#bubble-text');
  if (listenEl) heardObserver.observe(listenEl, { childList: true, characterData: true, subtree: true });
  if (bubbleEl) heardObserver.observe(bubbleEl, { childList: true, characterData: true, subtree: true });

  window.__fix244 = { parse, playMusic, stopMusic, answerName, version: 246 };
})();
