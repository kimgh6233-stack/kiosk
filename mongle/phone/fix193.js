// v193 보완: 텍스트로 말하기는 설정창이 아니라 작은 입력 카드만 연다.
// 홈센터(설정)는 루나를 4초 이상 꾹 누르거나 바로가기 메뉴의 홈센터로 연다(v225).
(() => {
  const $ = (s) => document.querySelector(s);
  let pillAt = 0;
  let petDownAt = 0;
  let petMoved = false;

  const style = document.createElement('style');
  style.textContent = `
    #ask { z-index: 60 !important; }
    #quick-actions { z-index: 59 !important; }
    #guide-pill { z-index: 58 !important; touch-action: manipulation; }
    #bubble { max-width: min(240px, calc(100vw - 24px)) !important; }
    body.show-ask #bubble.hint, body.typing #bubble.hint { opacity: 0 !important; pointer-events: none !important; }
    #pet { touch-action: none !important; -webkit-user-select: none; user-select: none; }
  `;
  document.head.appendChild(style);

  function closeSettingsIfWrong() {
    const sheet = $('#settings');
    if (!sheet || !sheet.classList.contains('open')) return;
    const longPressed = petDownAt && Date.now() - petDownAt >= 3800 && !petMoved;
    const fromHomeCenter = window.__dc225HomeCenterAt && Date.now() - window.__dc225HomeCenterAt < 3000;
    const fromPill = pillAt && Date.now() - pillAt < 1800;
    const typing = document.body.classList.contains('show-ask') || document.body.classList.contains('typing');
    if ((fromPill || typing) && !longPressed && !fromHomeCenter) {
      sheet.classList.remove('open');
      document.body.classList.remove('settings-open');
      const input = $('#ask-input');
      if (input && typing) setTimeout(() => input.focus({ preventScroll: true }), 30);
    }
  }

  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('#guide-pill')) pillAt = Date.now();
    if (e.target.closest && e.target.closest('#pet')) { petDownAt = Date.now(); petMoved = false; }
  }, true);
  document.addEventListener('pointermove', (e) => {
    if (petDownAt && e.target.closest && e.target.closest('#pet')) petMoved = true;
  }, true);
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('#guide-pill')) {
      pillAt = Date.now();
      closeSettingsIfWrong();
      setTimeout(closeSettingsIfWrong, 60);
      setTimeout(closeSettingsIfWrong, 350);
    }
  }, true);

  const sheet = $('#settings');
  if (sheet && window.MutationObserver) {
    new MutationObserver(closeSettingsIfWrong).observe(sheet, { attributes: true, attributeFilter: ['class'] });
  }

  // 말풍선이 알약·입력칸과 겹치면 위로 비켜 준다. 자주 재지 않아 렉을 줄인다.
  setInterval(() => {
    const bubble = $('#bubble');
    if (!bubble || !bubble.classList.contains('show') || document.hidden) return;
    if (window.__fix248 && document.body.classList.contains('screen-mode')) return;   // v248: 말풍선 자리는 fix248 한 곳이 맡는다
    const b = bubble.getBoundingClientRect();
    let lift = 0;
    for (const sel of ['#guide-pill', '#ask', '#quick-actions']) {
      const el = $(sel);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (r.width && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top) {
        lift = Math.max(lift, Math.ceil(b.bottom - r.top + 8));
      }
    }
    bubble.style.translate = lift ? `0 ${-lift}px` : '';
  }, 600);

  // 같은 캐릭터는 처음부터 끝까지 같은 목소리 하나로 말한다.
  try {
    const synth = window.speechSynthesis;
    if (synth && synth.speak && !synth.__dongchimiVoiceFixed) {
      const originalSpeak = synth.speak.bind(synth);
      let chosen = null;
      const pickVoice = () => {
        if (chosen) return chosen;
        const voices = synth.getVoices ? synth.getVoices() : [];
        const saved = localStorage.getItem('dongchimi-voice-name');
        chosen = voices.find((v) => v.name === saved)
          || voices.find((v) => /ko[-_]/i.test(v.lang) && /yuna|female|여성|여자/i.test(v.name))
          || voices.find((v) => /ko[-_]/i.test(v.lang))
          || null;
        if (chosen) localStorage.setItem('dongchimi-voice-name', chosen.name);
        return chosen;
      };
      if (synth.addEventListener) synth.addEventListener('voiceschanged', pickVoice);
      pickVoice();
      synth.speak = (utterance) => {
        const voice = pickVoice();
        if (voice && utterance) {
          utterance.voice = voice;
          utterance.lang = voice.lang || 'ko-KR';
          if (!utterance.pitch || utterance.pitch === 1) utterance.pitch = 1.12;
          if (!utterance.rate || utterance.rate === 1) utterance.rate = 1.02;
        }
        return originalSpeak(utterance);
      };
      synth.__dongchimiVoiceFixed = true;
    }
  } catch (e) { /* 목소리 고정은 실패해도 앱은 계속 쓴다 */ }
})();
