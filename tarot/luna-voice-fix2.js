// 제작소 공통 규칙 적용: 두 번 누르면 그 자리에서 음성으로 답하고 듣기 시작, 목소리는 하나로 고정.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__lunaVoiceFix2) return; window.__lunaVoiceFix2 = true;
  /* 루나 본체가 두 번 터치 듣기를 맡는다. 여기서 또 듣기를 열면 인식기가 겹쳐 실패한다. */
  if (document.getElementById('luna-guide')) return;
  let voice = null;
  function pick() {
    try {
      const vs = speechSynthesis.getVoices() || [];
      const ko = vs.filter(v => /^ko/i.test(v.lang || ''));
      voice = ko.find(v => /yuna|sora|seoyeon|female|여성/i.test(v.name)) || ko[0] || voice;
    } catch (e) {}
    return voice;
  }
  if ('speechSynthesis' in window) {
    pick(); speechSynthesis.addEventListener?.('voiceschanged', pick);
    const orig = speechSynthesis.speak.bind(speechSynthesis);
    let lastText = '', lastAt = 0;
    speechSynthesis.speak = (u) => {
      try {
        if (u && u.text) {
          const now = Date.now();
          if (u.text === lastText && now - lastAt < 1200) return;
          lastText = u.text; lastAt = now;
          const v = pick(); if (v) u.voice = v;
          u.lang = 'ko-KR'; u.pitch = 1.15; u.rate = 1.02; u.volume = 1;
        }
      } catch (e) {}
      orig(u);
    };
  }
  function bubble(text) {
    const root = document.getElementById('luna-guide');
    const b = root && root.querySelector('.lg-bubble');
    if (b) { b.textContent = text; root.classList.add('lg-say'); root.classList.remove('luna-quiet'); }
  }
  function startListening() {
    const mic = document.querySelector('#luna-sheet .lg-mic');
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (mic) { mic.click(); return; }
    if (!SR) { bubble('이 브라우저에서는 음성 듣기가 안 돼요. 글자로 말씀해 주세요.'); return; }
    try {
      const r = new SR(); r.lang = 'ko-KR'; r.interimResults = false;
      r.onresult = (e) => {
        const t = e.results?.[0]?.[0]?.transcript || '';
        const input = document.querySelector('#luna-sheet .lg-form input, #luna-ask input');
        if (input && t) { input.value = t; input.dispatchEvent(new Event('input', {bubbles:true})); }
        if (t) bubble(t);
      };
      r.onerror = () => bubble('잘 못 들었어요. 다시 두 번 눌러 말씀해 주세요.');
      r.start();
    } catch (e) { bubble('마이크를 켜지 못했어요. 글자로 말씀해 주세요.'); }
  }
  function speakThenListen() {
    bubble('네! 말씀하세요');
    window.dispatchEvent(new Event('luna-speaking-start'));
    let done = false;
    const go = () => { if (!done) { done = true; window.dispatchEvent(new Event('luna-speaking-end')); startListening(); } };
    try {
      if (!('speechSynthesis' in window)) { go(); return; }
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance('네! 말씀하세요'); u.volume = 1;
      u.onend = go; u.onerror = go;
      speechSynthesis.speak(u);
      setTimeout(go, 1800); // 음성이 막혀도 듣기는 시작한다
    } catch (e) { go(); }
  }
  let lastTap = 0, downX = 0, downY = 0;
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('#luna-guide .lg-pet, #luna-guide img')) { downX = e.clientX; downY = e.clientY; }
  }, true);
  document.addEventListener('pointerup', (e) => {
    if (!(e.target.closest && e.target.closest('#luna-guide .lg-pet, #luna-guide img'))) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 14) return; // 드래그는 제외
    const now = Date.now();
    if (now - lastTap < 450) { lastTap = 0; speakThenListen(); }
    else lastTap = now;
  }, true);
})();
