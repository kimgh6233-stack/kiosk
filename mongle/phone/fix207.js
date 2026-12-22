// v207: 5627 버스 질문 인식, 음성 인식 실패 시 다시 듣기·텍스트 안내,
// 토스·삼성증권 mPOP 등 금융 앱은 열지 않고 직접 누르기 안내로 통일(카운트다운 제거),
// 음성으로 검색하고 화면에서 찾아 표시·저장·순차 실행. 방식만 참고하고 원본을 복사하지 않는다.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix207) return;
  window.__fix207 = true;
  try { navigator.serviceWorker?.register('sw.js?v=207', { updateViaCache: 'none' }).then(r => r.update && r.update()).catch(() => {}); } catch (e) {}

  const $ = (s) => document.querySelector(s);
  const norm = (s) => String(s || '').toLowerCase().replace(/[\s.·_-]/g, '');
  const FINANCE = /(토스|toss|슈퍼토스|supertoss|mpop|엠팝|삼성증권|금융|은행|뱅크|뱅킹|증권|카드|결제|송금|이체|계좌|잔액|페이|지갑|월렛|농협|신협|수협|미래에셋|키움|업비트|빗썸|코인원|보험|연금|신한|국민|우리은행|하나은행|기업은행|카카오뱅크|케이뱅크|홈택스|정부24|주식|코인|대출|적금|예금|펀드|wallet|bank|payment|securities|finance|invest|trading|crypto|paypal)/i;
  const style = document.createElement('style');
  style.textContent = `
    #bubble.dc207{max-width:min(230px,calc(100vw - 28px)) !important;max-height:36vh !important;overflow:auto !important;box-sizing:border-box !important;word-break:keep-all !important;pointer-events:none !important;z-index:9998 !important}
    #bubble.dc207 #bubble-actions button{pointer-events:auto !important;min-height:36px}
    .dc207-mark{position:fixed;z-index:9996;border:3px solid #e4572e;border-radius:18px;pointer-events:none;
      box-shadow:0 0 0 3px rgba(255,255,255,.85),0 4px 14px rgba(0,0,0,.25);animation:dc207-pulse 900ms ease-out 3}
    @keyframes dc207-pulse{0%{transform:scale(1)}50%{transform:scale(1.07)}100%{transform:scale(1)}}
  `;
  document.head.appendChild(style);

  function badge() {
    let b = document.getElementById('ver-badge');
    if (!b) {
      b = document.createElement('div'); b.id = 'ver-badge';
      b.style.cssText = 'position:fixed;top:8px;right:10px;z-index:9999;font-size:11px;opacity:.55;pointer-events:none';
      document.body.appendChild(b);
    }
    b.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
    const v = document.getElementById('ver'); if (v) v.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
  }
  badge(); setInterval(badge, 1000);

  function speak(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text).replace(/\n/g, ' '));
      u.lang = 'ko-KR'; u.pitch = 1.15; u.rate = 1.02;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function hideBubble() {
    const b = $('#bubble');
    if (b) b.classList.remove('show', 'counting', 'dc207', 'dc205-opening');
  }
  function showBubble(text, actions, say) {
    const bubble = $('#bubble'), bt = $('#bubble-text'), ba = $('#bubble-actions');
    const state = $('#listen-state'); if (state) state.textContent = String(text).split('\n')[0];
    if (!bubble || !bt) return;
    bubble.classList.add('show', 'dc207');
    bubble.classList.remove('counting');
    bubble.style.visibility = 'visible'; bubble.style.opacity = '1';
    bt.textContent = text;
    if (ba) {
      ba.innerHTML = '';
      (actions || []).forEach((a) => {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.textContent = a.label;
        if (a.primary) btn.className = 'primary';
        btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); a.run(); });
        ba.appendChild(btn);
      });
    }
    clearTimeout(showBubble.timer);
    showBubble.timer = setTimeout(hideBubble, actions && actions.length ? 12000 : 5200);
    if (say) speak(text);
  }

  // ---- 금융 앱 통일: 토스도 mPOP도 열지 않는다 ----
  function guideFinance(name) {
    const label = String(name || '').replace(/\s*(앱|어플)?\s*(을|를)?\s*(열어|켜|실행|눌러|들어가).*$/, '').trim();
    showBubble(`${label || '금융 앱'}은 제가 열지 않아요.\n아이콘을 직접 눌러 주세요. 토스도 삼성증권 mPOP도 같아요.`,
      [{ label: '닫기', primary: true, run: hideBubble }], true);
  }
  // 카운트다운 창이 금융 앱을 열려 하면 취소하고 안내로 바꾼다.
  let financeGuardAt = 0;
  function guardFinanceCountdown() {
    const bubble = $('#bubble'), bt = $('#bubble-text');
    if (!bubble || !bt) return;
    const text = (bt.textContent || '').trim();
    if (!FINANCE.test(text)) return;
    if (!/(초\s*뒤|초\s*후|카운트다운|눌러\s*열|열게요|실행할게요|여는\s*중)/.test(text)) return;
    if (bubble.classList.contains('dc207')) return;
    const now = Date.now(); if (now - financeGuardAt < 900) return;
    financeGuardAt = now;
    const cancel = [...document.querySelectorAll('#bubble-actions button, #bubble button')]
      .find((b) => /취소|닫기|멈추/.test(b.textContent || ''));
    if (cancel) { try { cancel.click(); } catch (e) {} }
    bubble.classList.remove('counting', 'show');
    setTimeout(() => guideFinance(text.replace(/^\d+\s*초\s*(뒤에|후에)?\s*/, '')), 80);
  }
  // v237: body 전체 감시 → 말풍선(#bubble) 안만(매 프레임 style 변경마다 setTimeout(0)이 쌓이던 것 제거).
  new MutationObserver(() => setTimeout(guardFinanceCountdown, 0))
    .observe(document.getElementById('bubble') || document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
  setInterval(guardFinanceCountdown, 300);
  // 금융 앱 아이콘·링크 누르기 차단(넓은 선택자)
  document.addEventListener('click', (e) => {
    if (!e.isTrusted || !e.target.closest) return;
    const a = e.target.closest('a[href]');
    if (a && /^(supertoss|toss|mpop|samsungpop|kakaobank|pay|bank)/i.test(a.getAttribute('href') || '')) {
      e.preventDefault(); e.stopImmediatePropagation(); guideFinance('금융 앱'); return;
    }
    const el = e.target.closest('#default-home [data-default-app], .library-large-app, .library-expanded-app, .folder-item, [data-app], [data-name]');
    if (!el) return;
    const name = (el.getAttribute('data-default-app') || el.getAttribute('data-app') || el.getAttribute('data-name') || el.getAttribute('aria-label') || '').trim();
    if (name && FINANCE.test(name)) {
      e.preventDefault(); e.stopImmediatePropagation(); guideFinance(name);
    }
  }, true);

  // ---- 화면에서 찾기·표시·저장 ----
  function iconElements() {
    return [...document.querySelectorAll('#default-home [data-default-app], .library-large-app, .library-expanded-app, .folder-item, [data-app], [data-name], #default-home button, .folder-grid button')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 8 && r.height > 8;
      });
  }
  function elName(el) {
    return (el.getAttribute('data-default-app') || el.getAttribute('data-app') || el.getAttribute('data-name') ||
      el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function findOnScreen(query) {
    const q = norm(query); if (!q) return null;
    const els = iconElements();
    return els.find((el) => norm(elName(el)) === q) ||
           els.find((el) => norm(elName(el)).includes(q) || q.includes(norm(elName(el)))) || null;
  }
  function markElement(el, label) {
    document.querySelectorAll('.dc207-mark').forEach((m) => m.remove());
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    setTimeout(() => {
      const r = el.getBoundingClientRect();
      const m = document.createElement('div');
      m.className = 'dc207-mark';
      m.style.left = (r.left - 5) + 'px'; m.style.top = (r.top - 5) + 'px';
      m.style.width = (r.width + 10) + 'px'; m.style.height = (r.height + 10) + 'px';
      document.body.appendChild(m);
      setTimeout(() => m.remove(), 4200);
      // 루나가 표시한 곳 가까이로 비켜 서게 한다(가리지 않게 옆으로).
      const pet = $('#pet');
      if (pet) {
        const pw = pet.getBoundingClientRect().width || 96;
        const x = Math.max(8, Math.min(innerWidth - pw - 8, r.left - pw - 14));
        const y = Math.max(8, Math.min(innerHeight - pw - 90, r.top));
        pet.style.setProperty('left', x + 'px', 'important');
        pet.style.setProperty('top', y + 'px', 'important');
      }
    }, 260);
    showBubble(`여기 있어요. ${label || elName(el)} 표시했어요.`, [{ label: '닫기', primary: true, run: hideBubble }], true);
  }
  function savedList() {
    try { return JSON.parse(localStorage.getItem('dc207-saved') || '[]'); } catch (e) { return []; }
  }
  function savePlace(name) {
    const list = savedList().filter((x) => norm(x) !== norm(name));
    list.unshift(name);
    try { localStorage.setItem('dc207-saved', JSON.stringify(list.slice(0, 30))); } catch (e) {}
    showBubble(`${name} 저장했어요.\n“저장한 거 보여줘”라고 하면 다시 찾아 표시할게요.`,
      [{ label: '닫기', primary: true, run: hideBubble }], true);
  }

  // ---- 버스 ----
  function busAnswer(num) {
    const is5627 = String(num) === '5627';
    const where = is5627 ? '\n금천평생학습관·독산초등학교(18186)에서 구로디지털단지역 방향이에요.' : '';
    const q = encodeURIComponent(`${num} 버스 도착 ${is5627 ? '금천평생학습관 독산초등학교 18186' : ''}`);
    showBubble(`${num}번 버스요.${where}\n실시간 도착 분은 지금 이 화면에서 확인 안 돼요. 지어내지 않을게요. 아래에서 바로 확인해 주세요.`,
      [
        { label: '버스 도착 확인하기', primary: true, run: () => { window.location.href = 'https://m.search.naver.com/search.naver?query=' + q; } },
        { label: '닫기', run: hideBubble },
      ], true);
  }
  function normalizeSpeech(text) {
    return String(text || '')
      .replace(/오육이칠|오륙이칠/g, '5627')
      .replace(/(\d)\s+(?=\d)/g, '$1')
      .trim();
  }

  // ---- 음성 인식 실패: 다시 듣기·텍스트 안내 ----
  function retryListen() {
    hideBubble();
    const mic = $('#mic');
    const pet = $('#pet');
    if (mic) { mic.click(); return; }
    if (pet) pet.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  }
  function openText() {
    hideBubble();
    document.body.classList.add('show-ask', 'typing');
    const pill = $('#guide-pill'); if (pill) pill.click();
    setTimeout(() => { const i = $('#ask-input'); if (i) i.focus(); }, 250);
  }
  let failAt = 0;
  function guardListenFailure() {
    const state = ($('#listen-state') || {}).textContent || '';
    const bt = ($('#bubble-text') || {}).textContent || '';
    const text = state + ' ' + bt;
    if (!/(못\s*들었|잘\s*못\s*들|인식.*(안|못|실패)|말씀을\s*못|다시\s*말씀해)/.test(text)) return;
    const bubble = $('#bubble');
    if (bubble && bubble.classList.contains('dc207')) return;
    const now = Date.now(); if (now - failAt < 4000) return;
    failAt = now;
    showBubble('잘 못 들었어요. 다시 들을까요?\n아니면 텍스트로 써 주세요.',
      [
        { label: '다시 듣기', primary: true, run: retryListen },
        { label: '텍스트로 말하기', run: openText },
        { label: '닫기', run: hideBubble },
      ], true);
  }
  setInterval(guardListenFailure, 600);

  // ---- 명령 실행(순차) ----
  const SAFE_OPEN = [
    ['카카오톡', 'kakaotalk://'], ['카톡', 'kakaotalk://'],
    ['인스타그램', 'instagram://'], ['인스타', 'instagram://'],
    ['유튜브', 'youtube://'], ['유투브', 'youtube://'],
    ['네이버', 'naversearchapp://'], ['넷플릭스', 'nflx://'],
    ['사진', 'photos-redirect://'], ['캘린더', 'calshow://'], ['메모', 'mobilenotes://'], ['지도', 'maps://'],
  ];
  function cleanTarget(s) {
    return String(s || '')
      .replace(/^(루나야|루나|은리야|은리|동치미야|동치미)\s*/i, '')
      .replace(/\s*(앱|어플)?\s*(좀\s*)?(찾아|검색해|검색|표시해|표시|저장해|저장|열어|켜|실행해|실행|눌러|보여)\S*\s*$/i, '')
      .replace(/\s*(앱|어플|아이콘)$/i, '')
      .trim();
  }
  // 반환: 처리했으면 true
  function runOne(raw) {
    const text = normalizeSpeech(raw);
    if (!text) return false;
    // 버스: "5627 언제 와" 등
    const bus = text.match(/(\d{3,4})\s*(번)?\s*(버스)?\s*(언제|몇\s*분|도착|와|오)/) ||
                text.match(/(버스|정류장).*?(\d{3,4})/);
    if (bus && /(버스|언제|도착|몇\s*분)/.test(text)) {
      busAnswer(bus[1] && /^\d+$/.test(bus[1]) ? bus[1] : bus[2]);
      return true;
    }
    if (/5627/.test(text)) { busAnswer('5627'); return true; }
    // 저장한 거 보여줘
    if (/저장한\s*(거|것|곳)/.test(text) && /(보여|찾아|어디)/.test(text)) {
      const list = savedList();
      if (!list.length) { showBubble('아직 저장한 게 없어요.\n“카카오톡 저장해줘”처럼 말해 주세요.', [{ label: '닫기', primary: true, run: hideBubble }], true); return true; }
      const el = findOnScreen(list[0]);
      if (el) markElement(el, list[0]);
      else showBubble(`저장한 것: ${list.slice(0, 5).join(', ')}\n지금 화면에서는 못 찾았어요.`, [{ label: '닫기', primary: true, run: hideBubble }], true);
      return true;
    }
    const target = cleanTarget(text);
    // 금융 앱 열기/찾기: 열지 않고 안내만(표시도 하지 않는다)
    if (FINANCE.test(target) && /(열어|켜|실행|눌러|들어가|찾아|표시)/.test(text)) {
      guideFinance(target); return true;
    }
    // 저장
    if (/저장/.test(text) && target) {
      const el = findOnScreen(target);
      if (el) markElement(el, target);
      savePlace(target); return true;
    }
    // 찾기·표시·검색
    if (/(찾아|표시|검색|어디\s*있|보여)/.test(text) && target) {
      const el = findOnScreen(target);
      if (el) { markElement(el, target); return true; }
      const q = encodeURIComponent(target);
      showBubble(`지금 화면에서는 ${target}을 못 찾았어요.\n아이폰 웹앱은 다른 앱 안쪽을 볼 수 없어요. 웹에서 검색해 드릴까요?`,
        [
          { label: '웹에서 검색하기', primary: true, run: () => { window.location.href = 'https://m.search.naver.com/search.naver?query=' + q; } },
          { label: '닫기', run: hideBubble },
        ], true);
      return true;
    }
    // 안전한 앱 열기(순차 실행 안에서만; 단독 명령은 기존 흐름 유지)
    if (/(열어|켜|실행|눌러)/.test(text)) {
      const hit = SAFE_OPEN.find(([w]) => norm(target).includes(norm(w)));
      if (hit) {
        showBubble(`${hit[0]} 여는 중이에요.`);
        setTimeout(() => { window.location.href = hit[1]; }, 350);
        return true;
      }
    }
    return false;
  }
  function splitSequential(text) {
    return String(text || '')
      .split(/\s*(?:그리고|그다음에|다음에|하고\s*나서|한\s*다음)\s*/)
      .map((s) => s.trim()).filter(Boolean);
  }
  function runCommand(text) {
    const parts = splitSequential(text);
    if (parts.length < 2) return runOne(text);
    // 순차 실행: 앞 명령부터 차례로, 앱 열기는 마지막으로 미룬다.
    const opens = parts.filter((p) => /(열어|켜|실행)/.test(p));
    const rest = parts.filter((p) => !/(열어|켜|실행)/.test(p));
    const ordered = [...rest, ...opens];
    let handled = false;
    ordered.forEach((p, i) => {
      setTimeout(() => { if (runOne(p)) handled = true; }, i * 1400);
    });
    showBubble(`차례로 할게요. ${ordered.length}가지예요.`);
    return true;
  }

  document.addEventListener('submit', (e) => {
    const form = e.target.closest && e.target.closest('#ask');
    if (!form) return;
    const input = $('#ask-input');
    const text = input ? input.value.trim() : '';
    if (!text) return;
    const t = normalizeSpeech(text);
    const ours = /5627/.test(t) ||
      /(\d{3,4})\s*(번)?\s*버스/.test(t) ||
      /저장한\s*(거|것|곳)/.test(t) ||
      /(찾아|표시해|검색해|저장해)/.test(t) ||
      splitSequential(t).length >= 2 ||
      (FINANCE.test(t) && /(열어|켜|실행|눌러|들어가)/.test(t));
    if (!ours) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (input) { input.value = ''; input.blur(); }
    document.body.classList.remove('show-ask', 'typing');
    runCommand(t);
  }, true);
})();
