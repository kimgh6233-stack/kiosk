// 대파 AI 제작소 공통 기본값: 같은 디자인 비율·8방향·동물 움직임·같은 목소리.
// 큰 둥근 머리·작은 몸·망토·브로치가 든 원본 그림을 자르거나 찌그러뜨리지 않는다.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__daepaFactoryBase) return;
  window.__daepaFactoryBase = true;

  const style = document.createElement('style');
  style.textContent = `
    #pet,#luna-guide .lg-pet{aspect-ratio:1/1 !important;overflow:visible !important}
    #pet img,#pet svg,#pet canvas,#luna-guide .lg-pet img{
      width:100% !important;height:100% !important;max-width:none !important;max-height:none !important;
      object-fit:contain !important;object-position:50% 100% !important;
      transform-origin:50% 100% !important;image-rendering:auto !important;
    }
    #pet.daepa-moving img,#luna-guide.daepa-moving .lg-pet img{animation:daepa-cat-step 190ms ease-in-out infinite alternate !important}
    @keyframes daepa-cat-step{from{translate:0 0}to{translate:0 -2px}}
    @media (prefers-reduced-motion:reduce){
      #pet.daepa-moving img,#luna-guide.daepa-moving .lg-pet img{animation:none !important}
    }
  `;
  document.head.appendChild(style);

  const root = () => document.getElementById('pet') || document.getElementById('luna-guide');
  const badge = () => {
    ['ver-badge', 'ver'].forEach((id) => {
      const el = document.getElementById(id);
      if (el && document.getElementById('pet')) el.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
    });
  };
  badge();
  setInterval(badge, 1000);

  // 가로·세로 배율이 다른 변형은 형태를 깨뜨리므로 같은 배율로 되돌린다.
  // 좌우 반전(scaleX(-1))은 방향 표현이라 그대로 둔다.
  function normalizeTransform(el) {
    if (!el || !el.style || !el.style.transform) return;
    const next = el.style.transform.replace(
      /scale\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)/g,
      (all, x, y) => {
        const sx = Number(x), sy = Number(y);
        if (!Number.isFinite(sx) || !Number.isFinite(sy) || Math.abs(Math.abs(sx) - Math.abs(sy)) < 0.001) return all;
        const uniform = Math.max(Math.abs(sx), Math.abs(sy));
        return `scale(${sx < 0 ? -uniform : uniform}, ${sy < 0 ? -uniform : uniform})`;
      }
    );
    if (next !== el.style.transform) el.style.transform = next;
  }
  function normalizeDesign() {
    document.querySelectorAll('#pet,#flip,#hop,#pet img,#luna-guide .lg-pet,#luna-guide .lg-pet img')
      .forEach(normalizeTransform);
  }
  normalizeDesign();
  // v230: 문서 전체 감시는 모든 이동·말풍선 변경마다 불려 렉을 키웠다.
  // 캐릭터 요소 안쪽만 감시한다.
  const designRoot = root() || document.documentElement;
  new MutationObserver(() => {
    clearTimeout(window.__daepaDesignTimer);
    window.__daepaDesignTimer = setTimeout(normalizeDesign, 120);
  // v237: 'style'을 빼서 매 프레임 바뀌는 몸 transform마다 normalizeDesign이 돌지 않게 한다(그림·class가 바뀔 때만).
  }).observe(designRoot, { subtree: true, attributes: true, attributeFilter: ['class', 'src'] });

  // 이동 방향을 8방향으로 기록한다. 그림 자체는 찌그러뜨리지 않고,
  // 루나(고양이)는 사뿐한 작은 발걸음만 더한다.
  const dirs = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];
  let lastCenter = null;
  let stillSince = Date.now();
  setInterval(() => {
    const el = root();
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const center = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    if (lastCenter) {
      const dx = center.x - lastCenter.x;
      const dy = center.y - lastCenter.y;
      if (Math.hypot(dx, dy) >= 2) {
        const index = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8;
        el.dataset.daepaDir = dirs[index];
        el.classList.add('daepa-moving');
        stillSince = Date.now();
      } else if (Date.now() - stillSince > 450) {
        el.classList.remove('daepa-moving');
      }
    }
    lastCenter = center;
  }, 250);

  // 제작소 기본 목소리: 같은 한국어 목소리 하나, 같은 높낮이·속도.
  // 타로와 아이폰 동치미가 같은 주소 계열이라 고른 목소리를 함께 기억한다.
  const VOICE_KEY = 'daepa.factory.voiceURI';
  const PITCH = 1.15;
  const RATE = 1.02;
  let chosenVoice = null;
  function pickVoice() {
    try {
      const voices = speechSynthesis.getVoices() || [];
      if (!voices.length) return chosenVoice;
      const korean = voices.filter((v) => /^ko(?:-|_)/i.test(v.lang || ''));
      const pool = korean.length ? korean : voices;
      let saved = '';
      try { saved = localStorage.getItem(VOICE_KEY) || ''; } catch (e) {}
      chosenVoice =
        pool.find((v) => saved && v.voiceURI === saved) ||
        pool.find((v) => /yuna|sora|seoyeon|female|여성/i.test(v.name || '')) ||
        pool[0] ||
        chosenVoice;
      if (chosenVoice) {
        try { localStorage.setItem(VOICE_KEY, chosenVoice.voiceURI); } catch (e) {}
      }
    } catch (e) {}
    return chosenVoice;
  }
  if ('speechSynthesis' in window) {
    pickVoice();
    speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
    const speak = speechSynthesis.speak.bind(speechSynthesis);
    let lastText = '';
    let lastAt = 0;
    speechSynthesis.speak = (utterance) => {
      try {
        if (utterance && utterance.text) {
          const now = Date.now();
          if (utterance.text === lastText && now - lastAt < 1200) return;
          lastText = utterance.text;
          lastAt = now;
          const voice = pickVoice();
          if (voice) utterance.voice = voice;
          utterance.lang = 'ko-KR';
          utterance.pitch = PITCH;
          utterance.rate = RATE;
          utterance.volume = 1;
        }
      } catch (e) {}
      speak(utterance);
    };
    const stopVoice = () => { try { speechSynthesis.cancel(); } catch (e) {} };
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopVoice(); });
    addEventListener('pagehide', stopVoice);
  }
})();
