// v224: 두 번 터치 음성인식이 조용히 안 되던 문제 수정.
// 원인: fix201이 두 번 터치 즉시 상태 문구를 "듣고 있어요"로 바꿔,
// fix200의 대체 듣기 확인(/듣고 있어요/)이 본체 듣기가 시작된 것으로
// 오인해 대체 듣기를 열지 않았다. 본체 인식이 실패하면 아무 일도 없었다.
// 여기서는 실제 마이크 상태(#mic.on / 인식기 onstart)만 듣는 중으로 보고,
// 안 되면 이 파일이 직접 듣기를 열고, 막히면 이유와 키보드 마이크 길을
// 바로 보여 준다. 목소리는 기존 제작 음성·한 목소리 규칙을 건드리지 않는다.
(() => {
  const $ = (s) => document.querySelector(s);
  let rec = null;
  let lastTapAt = 0;
  let downX = 0, downY = 0, downAt = 0;
  let checkTimer = 0;

  function setState(text) {
    const st = $('#listen-state');
    if (st) st.textContent = text;
  }
  function showBubble(text) {
    const b = $('#bubble'), bt = $('#bubble-text');
    if (b && bt) {
      bt.textContent = text;
      b.classList.add('show');
      setTimeout(() => b.classList.remove('show'), 5200);
    }
    setState(text);
  }
  function micOn() {
    const mic = $('#mic');
    return !!(mic && mic.classList.contains('on'));
  }
  function overlayOpen() {
    return ['#settings', '#onboarding', '#download-sheet', '#folder-overlay']
      .some((s) => { const el = $(s); return el && !el.hidden &&
        getComputedStyle(el).display !== 'none'; });
  }
  function openTextCard() {
    document.body.classList.add('show-ask', 'typing');
    const pill = $('#guide-pill');
    if (pill) pill.click();
    setTimeout(() => { const i = $('#ask-input'); if (i) i.focus(); }, 300);
  }
  function submitHeard(text) {
    const input = $('#ask-input');
    const form = $('#ask');
    if (input) input.value = text;
    showBubble('“' + text.slice(0, 40) + '”라고 들었어요.');
    if (form && input) {
      // 본체 명령 처리로 그대로 넘긴다(앱 열기·안내 등 기존 길).
      setTimeout(() => {
        try { form.requestSubmit(); }
        catch (e) { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }
      }, 60);
    }
  }
  function directListen() {
    if (rec || micOn() || document.hidden || overlayOpen()) return;
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Rec) {
      showBubble('이 화면에서는 바로 듣기가 안 돼요. 입력 카드를 열어 키보드 마이크를 눌러 말해 주세요.');
      openTextCard();
      return;
    }
    try {
      rec = new Rec();
      rec.lang = 'ko-KR';
      rec.interimResults = true;
      rec.continuous = false;
      let heard = '';
      let started = false;
      rec.onstart = () => {
        started = true;
        setState('네! 듣고 있어요. 말씀해 주세요.');
        const mic = $('#mic'); if (mic) mic.classList.add('on');
      };
      rec.onresult = (e) => {
        heard = Array.from(e.results)
          .map((r) => (r[0] && r[0].transcript) || '').join('').trim();
        if (heard) setState('듣고 있어요 · “' + heard.slice(0, 40) + '”');
      };
      rec.onerror = (e) => {
        const err = e && e.error;
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          showBubble('마이크가 막혀 있어요. 아이폰 설정에서 Safari 마이크를 허용하거나, 입력 카드의 키보드 마이크로 말해 주세요.');
          openTextCard();
        } else if (err === 'no-speech' || err === 'aborted') {
          if (!heard) setState('마이크 꺼져 있어요 · 루나를 두 번 누르면 들어요');
        } else if (!heard) {
          showBubble('잘 못 들었어요. 루나를 다시 두 번 눌러 말해 주세요.');
        }
      };
      rec.onend = () => {
        rec = null;
        const mic = $('#mic'); if (mic) mic.classList.remove('on');
        if (heard) submitHeard(heard);
        else if (started) setState('마이크 꺼져 있어요 · 루나를 두 번 누르면 들어요');
      };
      setState('듣기 준비 중…');
      rec.start();
      // onstart가 안 오면 막힌 것으로 보고 이유를 보여 준다(조용히 끝나지 않게).
      setTimeout(() => {
        if (rec && !started) {
          try { rec.abort(); } catch (e) {}
          rec = null;
          showBubble('마이크를 켜지 못했어요. 입력 카드를 열어 키보드 마이크를 눌러 말해 주세요.');
          openTextCard();
        }
      }, 2500);
    } catch (e) {
      rec = null;
      showBubble('마이크를 켜지 못했어요. 입력 카드를 열어 키보드 마이크를 눌러 말해 주세요.');
      openTextCard();
    }
  }

  document.addEventListener('pointerdown', (e) => {
    if (!e.isTrusted || !(e.target.closest && e.target.closest('#pet'))) return;
    downX = e.clientX; downY = e.clientY; downAt = Date.now();
  }, true);

  document.addEventListener('pointerup', (e) => {
    if (!e.isTrusted || !(e.target.closest && e.target.closest('#pet'))) return;
    const now = Date.now();
    // 끌기·길게 누르기는 두 번 터치로 세지 않는다.
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 24 || now - downAt > 800) {
      lastTapAt = 0; return;
    }
    if (now - lastTapAt > 650) { lastTapAt = now; return; }
    lastTapAt = 0;
    if (document.hidden || overlayOpen()) return;
    // 가짜 "듣고 있어요"를 먼저 지우고 준비 중으로 정직하게 표시한다.
    setState('듣기 준비 중…');
    clearTimeout(checkTimer);
    checkTimer = setTimeout(() => {
      if (micOn() || rec) { setState('네! 듣고 있어요. 말씀해 주세요.'); return; }
      // 본체가 안 열었으면 여기서 직접 연다.
      directListen();
    }, 450);
  }, true);

  // 화면을 떠나면 직접 듣기도 바로 끈다.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rec) { try { rec.abort(); } catch (e) {} rec = null; }
  });
  window.addEventListener('pagehide', () => {
    if (rec) { try { rec.abort(); } catch (e) {} rec = null; }
  });
})();
