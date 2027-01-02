// v226: 맛집·치킨집·병원·약국 등 장소 검색은 네이버 연결로(지역을 말하면 그대로).
// v225: 말하기 방식(말풍선+음성 둘 다 기본·선택 가능), 바로가기 홈센터, 이름 부르면 듣기.
// 마이크는 두 번 터치·이름 호출 켜기·직접 선택할 때만 켠다. 한 목소리 규칙 유지.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix225) return;
  window.__fix225 = true;
  const $ = (s) => document.querySelector(s);
  const MODE_KEY = 'dongchimi-speech-mode';

  const style = document.createElement('style');
  style.textContent = [
    // 음성만: 말풍선은 숨기되 취소·선택 버튼이 있는 말풍선은 안전하게 남긴다.
    'body.dc225-voice-only #bubble:not(.counting):not(.has-field){opacity:0 !important;visibility:hidden !important;pointer-events:none !important}',
    '#dc225-home{margin:10px 0 4px;padding:12px;border:1px solid rgba(120,120,120,.35);border-radius:14px}',
    '#dc225-home .dc225-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}',
    '#dc225-home button{min-height:40px;padding:8px 12px;border-radius:999px}',
    '#dc225-home button[aria-pressed="true"]{font-weight:700;outline:2px solid currentColor}',
  ].join('\n');
  document.head.appendChild(style);

  function getMode() {
    try {
      const m = localStorage.getItem(MODE_KEY);
      if (m === 'both' || m === 'bubble' || m === 'voice') return m;
    } catch (e) {}
    return 'both'; // 기본: 말풍선+음성 둘 다
  }
  function applyMode(mode, announce) {
    try { localStorage.setItem(MODE_KEY, mode); } catch (e) {}
    document.body.classList.toggle('dc225-voice-only', mode === 'voice');
    const voice = $('#voice');
    if (voice) {
      const want = mode !== 'bubble';
      if (voice.checked !== want) {
        voice.checked = want;
        voice.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    if (mode === 'bubble') { try { speechSynthesis.cancel(); } catch (e) {} }
    document.querySelectorAll('[data-dc225-mode]').forEach((b) => {
      b.setAttribute('aria-pressed', b.getAttribute('data-dc225-mode') === mode ? 'true' : 'false');
    });
    if (announce) showBubble(mode === 'both'
      ? '말풍선과 음성 둘 다로 말할게요.'
      : mode === 'bubble' ? '말풍선으로만 말할게요.' : '음성으로만 말할게요. 취소 버튼은 말풍선으로 보여 드릴게요.');
    return mode;
  }
  function showBubble(text, actions) {
    const b = $('#bubble'), bt = $('#bubble-text'), ba = $('#bubble-actions');
    if (!b || !bt) return;
    bt.textContent = text;
    b.classList.add('show');
    if (ba) {
      ba.innerHTML = '';
      (actions && actions.length ? actions : [{ label: '닫기' }]).forEach((a) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = a.label;
        if (a.primary) btn.className = 'primary';
        btn.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          if (a.run) a.run(); else b.classList.remove('show');
        });
        ba.appendChild(btn);
      });
    }
    clearTimeout(showBubble._t);
    showBubble._t = setTimeout(() => b.classList.remove('show'), 7000);
  }

  // 홈센터: 바로가기 메뉴 항목 + 4초 꾹 누르기(기존) 둘 다 같은 설정창을 연다.
  function openHomeCenter() {
    window.__dc225HomeCenterAt = Date.now(); // fix193 가드의 홈센터 예외
    const sheet = $('#settings');
    if (!sheet) return;
    sheet.hidden = false;
    sheet.classList.add('open');
    document.body.classList.add('settings-open');
    const qa = $('#quick-actions');
    if (qa) { qa.classList.remove('open'); qa.setAttribute('aria-hidden', 'true'); }
    const pill = $('#guide-pill');
    if (pill) pill.setAttribute('aria-expanded', 'false');
    sheet.scrollTop = 0;
  }
  const homeBtn = $('#dc225-homecenter');
  if (homeBtn) homeBtn.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation(); openHomeCenter();
  });

  // 설정창 맨 위 홈센터 구역: 말하기 방식 선택 + 이름 부르면 듣기 켜기/끄기.
  function buildHomeSection() {
    const sheet = $('#settings .sheet') || $('#settings');
    if (!sheet || $('#dc225-home')) return;
    const sec = document.createElement('div');
    sec.id = 'dc225-home';
    sec.innerHTML =
      '<p class="field-label">홈센터 · 말하기 방식</p>' +
      '<p class="hint">기본은 말풍선과 음성 둘 다예요. 두 번 터치하면 바로 듣고, ' +
      '아래에서 이름 부르면 듣기를 켜면 이름만 불러도 들어요. 마이크는 켠 동안에만 열려요.</p>' +
      '<div class="dc225-row" role="group" aria-label="말하기 방식">' +
      '<button type="button" data-dc225-mode="both">말풍선+음성 둘 다</button>' +
      '<button type="button" data-dc225-mode="bubble">말풍선만</button>' +
      '<button type="button" data-dc225-mode="voice">음성만</button>' +
      '</div>' +
      '<div class="dc225-row">' +
      '<button type="button" id="dc225-wake" aria-pressed="false">이름 부르면 듣기 켜기</button>' +
      '</div>' +
      '<p class="hint" id="dc225-wake-state">이름 부르면 듣기는 꺼져 있어요. 켜면 마이크 표시(주황 점)가 켜져요.</p>';
    const head = sheet.querySelector('.sheet-head');
    if (head && head.parentNode === sheet) head.after(sec); else sheet.prepend(sec);
    sec.querySelectorAll('[data-dc225-mode]').forEach((b) => {
      b.addEventListener('click', () => applyMode(b.getAttribute('data-dc225-mode'), true));
    });
    const wakeBtn = sec.querySelector('#dc225-wake');
    wakeBtn.addEventListener('click', () => {
      const wake = $('#wake');
      if (wake) wake.click(); // 기존 이름 호출 길을 그대로 쓴다
      setTimeout(syncWake, 120);
    });
    syncWake();
  }
  function syncWake() {
    const wake = $('#wake'), btn = $('#dc225-wake'), st = $('#dc225-wake-state');
    if (!btn) return;
    const on = !!(wake && wake.checked);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.textContent = on ? '이름 부르면 듣기 끄기' : '이름 부르면 듣기 켜기';
    if (st) st.textContent = on
      ? '이름 부르면 듣기가 켜져 있어요. 이름을 부르면 바로 들어요. 앱을 나가면 마이크가 꺼져요.'
      : '이름 부르면 듣기는 꺼져 있어요. 켜면 마이크 표시(주황 점)가 켜져요.';
  }
  window.__fix225SyncWake = syncWake;   // v251: app.js가 저장된 이름 호출 상태를 스위치·버튼 표시에 맞출 때 쓴다
  const wakeEl = $('#wake');
  if (wakeEl) wakeEl.addEventListener('change', syncWake);

  // ---- 주변 장소 검색: 팁 답변이 아니라 네이버에서 주변을 찾아 준다 ----
  const CATS = ['동물병원', '정신건강의학과', '이비인후과', '정형외과', '산부인과', '비뇨기과', '피부과', '치과', '한의원', '안과', '내과', '소아과', '의원', '클리닉', '병원', '약국', '치킨집', '피자집', '햄버거집', '고깃집', '횟집', '국밥집', '분식집', '중식당', '일식집', '양식집', '술집', '맛집', '카페', '식당', '음식점', '빵집', '베이커리', '디저트카페', '편의점', '마트', '시장', '문구점', '철물점', '꽃집', '미용실', '네일샵', '목욕탕', '찜질방', '헬스장', '수영장', '세탁소', '수선집', '사진관', '안경점', '휴대폰매장', '서점', '학원', '어린이집', '유치원', '학교', '도서관', '은행', '우체국', '주민센터', '경찰서', '소방서', '주차장', '주유소', '충전소', '카센터', '정비소', '영화관', '노래방', '피시방', 'PC방', '볼링장', '당구장', '호텔', '모텔', '펜션', '공원', '화장실', '버스정류장', '지하철역', '기차역', '공항', '터미널', '놀이터', '명소', '관광지', '가게', '매장', '상점'];
  function stripCall(t) {
    let s = String(t || '').replace(/\s+/g, ' ').trim();
    const nameEl = $('#pet-name');
    const names = ['루나야', '루나아', '루나', '은리야', '은리', '동치미야', '동치아', '동치미', '몽글아', '몽글이'];
    const custom = nameEl && nameEl.value ? nameEl.value.trim() : '';
    if (custom) names.unshift(custom + '야', custom + '아', custom);
    for (const n of names) {
      if (s === n || s.startsWith(n + ' ') || s.startsWith(n + ',') || s.startsWith(n + '!')) {
        s = s.slice(n.length).replace(/^[\s,!]+/, '').trim();
        break;
      }
    }
    return s;
  }
  function placeQuery(raw) {
    const t = stripCall(raw).replace(/[.!?~]+$/, '').trim();
    if (!t) return null;
    const nearby = /(주변|근처|가까운|내\s*주변|여기서\s*가까운)/.test(t);
    const searchVerb = /(검색|찾아|어디\s*있|보여줘|알려줘|추천)/.test(t);
    const naver = /네이버/.test(t);
    if (/(팁|방법|관리법|레시피|만드는\s*법|어떻게)/.test(t) && !(naver && /검색/.test(t))) return null;
    const cat = CATS.find((c) => t.includes(c));
    if (cat && (nearby || naver || searchVerb)) {
      let before = t.slice(0, t.indexOf(cat))
        .replace(/네이버(에서|로|에)?/g, ' ')
        .replace(/(주변|근처|가까운|내\s*주변|여기서)/g, ' ')
        .replace(/\s+/g, ' ').trim();
      if (/^(좀|제발|나|저|우리|여기|거기)$/.test(before)) before = '';
      const query = before && before.length <= 16 ? before + ' ' + cat : '주변 ' + cat;
      return { query, cat: query };
    }
    if (nearby) {
      const m = t.replace(/네이버(에서|로|에)?/g, ' ')
        .match(/(?:주변|근처|가까운)\s*(.+?)\s*(?:검색해\s*줘|검색|찾아\s*줘|찾아줘|찾아|어디\s*있어|보여줘|알려줘|추천해\s*줘|추천)?$/);
      const what = m && m[1] ? m[1].trim() : '';
      if (what && what.length <= 14 && !/(팁|방법|날씨|뉴스)/.test(what)) return { query: '주변 ' + what, cat: '주변 ' + what };
    }
    if (searchVerb) {
      const m = t.replace(/네이버(에서|로|에)?/g, ' ')
        .match(/^(.+?(?:집|점|가게|매장))\s*(?:검색해\s*줘|검색|찾아\s*줘|찾아줘|찾아|어디\s*있어|보여줘|알려줘|추천해\s*줘|추천)/);
      if (m && m[1].trim().length <= 18) return { query: '주변 ' + m[1].trim(), cat: '주변 ' + m[1].trim() };
    }
    return null;
  }
  function openNaverPlace(p) {
    const q = encodeURIComponent(p.query);
    const searchUrl = 'https://m.search.naver.com/search.naver?query=' + q;
    const mapUrl = 'https://m.map.naver.com/search?query=' + encodeURIComponent(p.cat);
    let cancelled = false;
    showBubble('네이버에서 ' + p.query + '를 찾아 드릴게요.', [
      { label: '네이버 지도에서 보기', primary: true, run: () => { cancelled = true; location.href = mapUrl; } },
      { label: '네이버 검색에서 보기', run: () => { cancelled = true; location.href = searchUrl; } },
      { label: '취소', run: () => { cancelled = true; const b = $('#bubble'); if (b) b.classList.remove('show'); } },
    ]);
    setTimeout(() => { if (!cancelled && !document.hidden) location.href = searchUrl; }, 1400);
  }

  const form = $('#ask');
  if (form) {
    form.addEventListener('submit', (e) => {
      const input = $('#ask-input');
      const value = input ? input.value : '';
      const t = stripCall(value);
      // 이름만 부르면 바로 듣기 시작(두 번 터치와 같은 길).
      if (!t && value.trim()) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (input) input.value = '';
        showBubble('네! 말씀하세요.');
        const mic = $('#mic');
        if (mic) setTimeout(() => mic.click(), 250);
        return;
      }
      const modeCmd = t.match(/(말풍선\s*과?\s*음성\s*둘\s*다|둘\s*다로|말풍선만|음성만)/);
      if (modeCmd && /(해|말해|바꿔|켜|로)/.test(t) && t.length <= 24) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (input) input.value = '';
        applyMode(/말풍선만/.test(t) ? 'bubble' : /음성만/.test(t) ? 'voice' : 'both', true);
        return;
      }
      const p = placeQuery(value);
      if (p) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (input) input.value = '';
        openNaverPlace(p);
      }
    }, true);
  }

  buildHomeSection();
  // 본체(app.js 모듈)가 설정을 읽은 뒤에도 기본값이 둘 다가 되게 한 번 더 맞춘다.
  applyMode(getMode(), false);
  document.addEventListener('DOMContentLoaded', () => { buildHomeSection(); applyMode(getMode(), false); syncWake(); });
  setTimeout(() => { buildHomeSection(); applyMode(getMode(), false); syncWake(); }, 900);

  window.__dc225 = { placeQuery, stripCall, getMode, applyMode, openHomeCenter, version: 225 };
})();
