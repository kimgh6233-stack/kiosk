// v248 (2026-12-29 21:30 실아이폰 v247 영상 문제 9건 통합 수정)
//  - 새 패치를 덧붙이지 않고, 같은 요소(알약·이름표·말풍선)를 여러 스크립트가 서로 다른 transform으로
//    덮어쓰던 원인을 없앤다. fix238/239/240/247은 index.html에서 빼고(삭제), 그중 계속 필요한 CSS는
//    여기로 옮겼다. 화면(screen-mode 홈)에서 알약·이름표·말풍선 자리는 이 파일 하나만 정한다.
//  1) 알약: DOM에 정확히 1개만 남기고(중복 제거), 화면 홈에서는 html.dc248-own 규칙 하나만 자리를 정한다.
//     시작 기본 자리(--dc248-px/py 기본값)를 첫 계산 자리와 같게 두어 첫 프레임에 튀거나 잔상이 남지 않는다.
//  2) 이름표: app.js tick이 #pet transform을 쓴 같은 프레임 뒤에 바로 읽어(0프레임 지연) 머리 위에 붙인다.
//     불투명 pill 배경·테두리로 폴더 이름 위에서도 또렷하게 읽힌다.
//  3) 말풍선: 폴더 칸(실제 DOM)·위젯·검색/독 띠·알약·이름표·배지를 실측 사각형으로 두고 겹침이 가장 적은
//     자리(머리 위 → 옆 → 아래)를 고른다. 자리가 괜찮으면 유지(깜빡임 방지).
//  4) 카운트다운 카드: 화면 아래 고정 시트(독립 레이어) — 불투명 배경, 고정 패딩, 버튼 줄바꿈 금지.
//  5) 버튼 있는 안내 카드(단축어 안내·메뉴): 같은 아래 시트로 고정 — 화면 위로 튀지 않는다.
//  6)·7)·8) 이동·빈 빨간 박스·앱 이동 안내는 app.js에서 직접 고친다.
//  캐릭터 그림·비율·BGM·확정 디자인은 건드리지 않는다. 실제 아이폰 확인 전에는 완료가 아니다.
(() => {
  if (window.__fix248) return;
  window.__fix248 = true;

  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const html = document.documentElement;

  const style = document.createElement('style');
  style.id = 'dc-fix248';
  style.textContent = `
    /* ── 1) 알약: fix248이 소유(html.dc248-own)할 때만 이 규칙 하나가 자리·표시를 정한다 ── */
    html.dc248-own body.screen-mode #stage > #guide-pill.dc248pill{
      position: fixed !important; left: 0 !important; top: 0 !important; right: auto !important; bottom: auto !important;
      margin: 0 !important; translate: none !important;
      transform: translate3d(var(--dc248-px, calc(50vw - 86px)), var(--dc248-py, calc(81.3dvh - 42px)), 0) !important;
      will-change: auto !important; transition: none !important;
      display: inline-flex !important; visibility: visible !important; opacity: 1 !important; pointer-events: auto !important;
      width: max-content !important; min-width: 0 !important; max-width: calc(100vw - 16px) !important;
      height: auto !important; min-height: 26px !important; max-height: 32px !important;
      align-self: flex-start !important; flex: none !important; line-height: 1.25 !important;
      box-sizing: border-box !important; overflow: hidden !important; white-space: nowrap !important;
      z-index: 9998 !important; font-size: 12px !important; padding: 5px 10px !important;
    }
    /* ── 2) 이름표: 불투명 pill, 본체 머리 위에 붙어 한 몸으로 따라온다 ── */
    html body.screen-mode #dc-nameplate.dc248plate.dc248plate{
      position: fixed !important; left: 0 !important; top: 0 !important; right: auto !important; bottom: auto !important;
      margin: 0 !important; translate: none !important;
      transform: translate3d(var(--dc248-nx, calc(50vw - 24px)), var(--dc248-ny, calc(66dvh)), 0) !important;
      will-change: auto !important; transition: none !important;
      display: block !important; visibility: visible !important; opacity: 1 !important;
      padding: 3px 10px !important; border-radius: 999px !important;
      background: #101a14 !important;
      border: 1px solid rgba(255, 255, 255, .38) !important;
      box-shadow: 0 3px 10px rgba(0, 0, 0, .5) !important;
      color: #fff !important; font: 800 12.5px/1.2 system-ui, -apple-system, sans-serif !important;
      letter-spacing: -.01em !important; text-shadow: none !important; white-space: nowrap !important;
      z-index: 2147483000 !important; pointer-events: none !important;
    }
    /* 1b) 유결 8방향 그림은 그림 안에 방향이 있다: sideLeft 거울 뒤집기 끔 + 그림 상자를 #pet 상자에 꼭 맞춤 (fix239에서 통합) */
    html body #pet[data-view="sideLeft"] #flip{ transform: none !important; }
    html body #pet #hop img.mongle-img{
      inset: 0 !important; left: 0 !important; top: 0 !important; right: 0 !important; bottom: 0 !important;
      width: 100% !important; height: 100% !important;
    }
    /* 버전 배지: 우측 16px 안쪽 (fix238에서 통합) */
    html body #dc-version-badge{
      top: calc(env(safe-area-inset-top, 0px) + 2px) !important; right: 16px !important;
      padding: 2px 7px !important; font-size: 10.5px !important; line-height: 1.1 !important;
    }
    /* screen-mode 입력창은 항상 키보드 위(화면 아래) 기준 (fix247에서 통합) */
    html body.screen-mode.show-ask #ask, html body.screen-mode.typing #ask, html body.screen-mode.keyboard-open #ask{
      top: auto !important; bottom: calc(var(--keyboard-inset, 0px) + 10px) !important;
    }
    /* ── 4·5) 버튼 있는 카드(카운트다운·단축어 안내·메뉴) = 화면 아래 고정 시트 ── */
    html body.screen-mode #bubble.dc248-sheet.show{
      position: fixed !important; left: 12px !important; right: 12px !important; top: auto !important;
      bottom: calc(env(safe-area-inset-bottom, 0px) + 14px) !important;
      margin: 0 !important; translate: none !important; transform: none !important;
      width: auto !important; max-width: none !important; max-height: calc(100dvh - 130px) !important;
      padding: 14px 16px 16px !important; border-radius: 20px !important; box-sizing: border-box !important;
      background: #fbf8f1 !important; opacity: 1 !important; visibility: visible !important;
      box-shadow: 0 14px 36px rgba(0, 0, 0, .48), 0 0 0 1px rgba(29, 36, 32, .10) !important;
      z-index: 2147482500 !important; overflow: visible !important; pointer-events: auto !important;
      transition: opacity 120ms ease !important;
    }
    html body.screen-mode #bubble.dc248-sheet::after{ display: none !important; }
    html body.screen-mode #bubble.dc248-sheet #bubble-text{
      font-size: 15px !important; line-height: 1.45 !important; text-align: center !important;
      max-height: none !important; overflow: visible !important; white-space: pre-line !important;
      word-break: keep-all !important; overflow-wrap: anywhere !important;
    }
    html body.screen-mode #bubble.dc248-sheet #bubble-text .count-chip{
      font-size: 15px !important; min-width: 44px !important; padding: 1px 10px !important; vertical-align: 0 !important;
    }
    html body.screen-mode #bubble.dc248-sheet #bubble-text .count-note{
      display: block !important; margin-top: 6px !important; font-size: 12.5px !important; font-weight: 600 !important;
      line-height: 1.35 !important; color: #4b5a52 !important; word-break: keep-all !important;
    }
    html body.screen-mode #bubble.dc248-sheet #bubble-actions{
      display: flex !important; flex-wrap: wrap !important; justify-content: center !important; gap: 8px !important;
      margin-top: 10px !important; max-height: none !important; overflow: visible !important;
    }
    html body.screen-mode #bubble.dc248-sheet #bubble-actions button{
      flex: 1 1 42% !important; min-width: 0 !important; min-height: 46px !important; padding: 6px 12px !important;
      font-size: 15px !important; font-weight: 700 !important; white-space: nowrap !important;
      word-break: keep-all !important; line-height: 1.2 !important; border-radius: 14px !important;
    }
    html body.screen-mode #bubble.dc248-sheet #bubble-actions button.primary{ flex-basis: 100% !important; }
    /* 옆에 붙는 말풍선은 몸 옆 빈 폭에 맞춰 좁게 접는다(폴더 아이콘·글자를 덮지 않게) */
    html body.screen-mode #bubble.dc248-side.show{
      max-width: var(--dc248-maxw, 140px) !important;
    }
    /* 아래 시트 카드가 열려 있는 동안에는 하단 접근성 버튼·자막 바를 숨겨 카드 버튼과 겹치지 않게 */
    html body.dc248-card #daepa-a11y-btn, html body.dc248-card #daepa-caption{ display: none !important; }
    /* 빨간 표시 자리: 예전 180ms transform 전환이 화면을 가로질러 날아오며 빈 빨간 박스처럼 보였다 */
    html body .focus-ring{ transition: opacity 120ms ease !important; }
  `;
  document.head.appendChild(style);

  const pet = () => document.getElementById('pet');
  const plate = () => document.getElementById('dc-nameplate');
  const pill = () => document.getElementById('guide-pill');
  const bubbleEl = () => document.getElementById('bubble');
  const qa = () => document.getElementById('quick-actions');
  const askEl = () => document.getElementById('ask');

  // ── 중복 DOM 강제 정리: 알약·이름표·말풍선은 화면에 하나씩만 ──
  function dedupe() {
    let removed = false;
    for (const sel of ['#guide-pill', '#dc-nameplate', '#bubble', '#pet']) {
      const els = document.querySelectorAll(sel);
      for (let i = 1; i < els.length; i++) { els[i].remove(); removed = true; }
    }
    return removed;
  }
  dedupe();
  try {
    const mo = new MutationObserver((muts) => {
      for (const m of muts) {
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1) continue;
          if (n.id === 'guide-pill' || n.id === 'dc-nameplate' || n.id === 'bubble' || n.id === 'pet'
              || (n.querySelector && n.querySelector('#guide-pill, #dc-nameplate, #bubble'))) { dedupe(); return; }
        }
      }
    });
    mo.observe(document.body, { childList: true });
    const stg = document.getElementById('stage');
    if (stg) mo.observe(stg, { childList: true });
  } catch (e) { /* 관찰자를 못 만들면 주기 확인으로 대신한다 */ }

  // ── 상태 판정 ──
  function overlayVisible(sel) {
    const el = $(sel);
    if (!el || el.hidden) return false;
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }
  function screenOn() {
    return document.body.classList.contains('screen-mode') && !document.body.classList.contains('device-frame-on');
  }
  function pageIdx() { return document.body.dataset.homePage ? String(document.body.dataset.homePage) : '0'; }
  function ownPillState() {
    if (!screenOn() || pageIdx() !== '0') return false;
    const b = document.body.classList;
    if (b.contains('folder-open') || b.contains('folder-opening') || b.contains('settings-open') || b.contains('sensitive-folder')) return false;
    if (b.contains('show-ask') || b.contains('typing') || b.contains('keyboard-open')) return false;
    if (overlayVisible('#onboarding') || overlayVisible('#download-sheet')) return false;
    return true;
  }
  function ownPlateState() {
    if (!screenOn() || pageIdx() !== '0') return false;
    const b = document.body.classList;
    if (b.contains('folder-open') || b.contains('folder-opening') || b.contains('settings-open') || b.contains('sensitive-folder')) return false;
    if (overlayVisible('#onboarding') || overlayVisible('#download-sheet')) return false;
    return true;
  }
  function ownBubbleState() {
    if (!screenOn() || pageIdx() !== '0') return false;
    const b = document.body.classList;
    if (b.contains('folder-open') || b.contains('folder-opening') || b.contains('settings-open') || b.contains('page-open')
        || b.contains('show-ask') || b.contains('typing') || b.contains('keyboard-open')
        || b.contains('picking') || b.contains('sensitive-folder')) return false;
    return true;
  }

  // 실제로 보이는 몸(그림 알파: 가로 10.16~90.10%, 세로 9.38~90.83%)의 상자. #hop 배율 0.98.
  function bodyBox(pr) {
    const ch = pr.height * 0.98;
    const cw = ch * (384 / 480);
    const cx = pr.left + pr.width / 2;
    const top = pr.bottom - ch;
    const x0 = cx - cw / 2 + cw * 0.1016, x1 = cx - cw / 2 + cw * 0.9010;
    const y0 = top + ch * 0.0938, y1 = top + ch * 0.9083;
    return { l: x0, r: x1, t: y0, b: y1, cx, w: x1 - x0, h: y1 - y0 };
  }
  function topSafe() {
    // v252: 상단 안내 배너(#dc198-limit)가 보이면 그 아래를 안전선으로 삼아 말풍선·이름표가 배너를 덮지 않게 한다.
    let top = 0;
    const bd = document.getElementById('dc-version-badge');
    if (bd) { const r = bd.getBoundingClientRect(); if (r.height > 0) top = Math.max(0, Math.round(r.top - 2)); }
    const note = document.getElementById('dc198-limit');
    if (note) {
      const cs = getComputedStyle(note); const nr = note.getBoundingClientRect();
      if (nr.width > 80 && nr.height > 8 && cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05 && nr.bottom > 0) {
        top = Math.max(top, Math.round(nr.bottom + 3));
      }
    }
    return top;
  }
  const rectOf = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1 ? { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } : null;
  };
  function elVisible(el) {
    if (!el) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    const r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  }

  // 알약·말풍선이 피해야 할 자리: 폴더 칸(실제 DOM = 아이콘+이름), 위젯, 검색·독 띠
  let obstCache = { key: '', at: 0, rects: [] };
  function obstacles() {
    const key = innerWidth + 'x' + innerHeight + '|' + pageIdx();
    const now = performance.now();
    if (obstCache.key === key && now - obstCache.at < 700) return obstCache.rects;
    const rects = [];
    document.querySelectorAll('#folder-thumbs .layout-cell').forEach((el) => {
      if (el.classList.contains('dock-cell')) return;
      const r = rectOf(el);
      if (r) rects.push({ l: r.l, t: r.t, r: r.r, b: r.b, w: 200 });
    });
    document.querySelectorAll('#live-widgets .live-widget').forEach((el) => {
      const r = rectOf(el);
      if (r) rects.push({ l: r.l, t: r.t, r: r.r, b: r.b, w: 120 });
    });
    const bandTop = Math.min(innerHeight * 0.813 - 14, innerHeight * 0.8734 - 10);
    rects.push({ l: 0, t: bandTop, r: innerWidth, b: innerHeight, w: 200 });
    obstCache = { key, at: now, rects };
    return rects;
  }
  function overlapPx(a, b) {
    const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
    const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    return w > 0 && h > 0 ? w * h : 0;
  }

  // ── 이름표·알약 자리 (fix247에서 통합, 한 rAF에서 pet과 같은 프레임에 잰다) ──
  let plateW = 0, plateH = 0, pillW = 0, pillH = 0;
  let lastPlateKey = '', lastPillKey = '', lastQaKey = '';
  const resetCache = () => { plateW = plateH = pillW = pillH = 0; lastPlateKey = lastPillKey = lastQaKey = ''; measureKey = ''; };
  addEventListener('resize', resetCache);
  addEventListener('orientationchange', resetCache);

  function placePlate(pr, box) {
    const el = plate();
    if (!el) return;
    const ownP = ownPlateState();
    html.classList.toggle('dc248-plate-own', ownP);
    el.classList.remove('dc248plate');   // 아래에서 다시 붙인다(상태가 바뀌면 클래스가 없어야 숨김 규칙이 이긴다)
    if (!ownP) { lastPlateKey = ''; return; }
    if (!plateW) { plateW = el.offsetWidth || 46; plateH = el.offsetHeight || 20; }
    const vw = innerWidth, vh = innerHeight;
    const minY = topSafe() + 2;
    // 머리 위·가로 중앙. 귀 끝(top)에 3px 걸쳐 '한 몸으로 붙어' 보이게 한다.
    const x = Math.round(clamp(box.cx - plateW / 2, 8, Math.max(8, vw - 8 - plateW)));
    const y = Math.round(clamp(box.t - plateH + 3, minY, Math.max(minY, vh - 8 - plateH)));
    const key = x + ':' + y;
    el.classList.add('dc248plate');
    if (key !== lastPlateKey) {
      lastPlateKey = key;
      el.style.setProperty('--dc248-nx', x + 'px');
      el.style.setProperty('--dc248-ny', y + 'px');
    }
  }

  function placePill(pr, box) {
    const el = pill();
    if (!el) return;
    const own = ownPillState() && pr.width > 4;
    html.classList.toggle('dc248-own', own);
    if (!own) { el.classList.remove('dc248pill'); lastPillKey = ''; return; }
    if (!pillW) { pillW = el.offsetWidth || 172; pillH = el.offsetHeight || 26; }
    const vw = innerWidth, vh = innerHeight;
    let x = Math.round(clamp(box.cx - pillW / 2, 8, Math.max(8, vw - 8 - pillW)));
    let y = Math.round(box.b + 4);
    // 검색 버튼(위 81.3%)·독(위 87.34%) 띠는 가리지 않는다
    const bottomLine = Math.min(vh * 0.813 - 16, vh * 0.8734 - 12);
    const maxY = Math.round(Math.max(8, bottomLine - pillH));
    if (y > maxY) {
      y = maxY;
      const coversX = x < box.r + 6 && x + pillW > box.l - 6;
      const coversY = y < box.b && y + pillH > box.t;
      if (coversX && coversY) {
        // 발밑이 좁아 몸을 덮게 될 때: 몸 옆 빈 자리 → 그래도 없으면 안전선 자리 그대로 몸 아래
        const leftX = Math.round(clamp(box.l - 8 - pillW, 8, Math.max(8, vw - 8 - pillW)));
        const rightX = Math.round(clamp(box.r + 8, 8, Math.max(8, vw - 8 - pillW)));
        if (leftX + pillW <= box.l - 6) x = leftX;
        else if (rightX >= box.r + 6) x = rightX;
      }
    }
    const key = x + ':' + y;
    el.classList.add('dc248pill');
    if (key !== lastPillKey) {
      lastPillKey = key;
      el.style.setProperty('--dc248-px', x + 'px');
      el.style.setProperty('--dc248-py', y + 'px');
    }
  }

  // ── 3·4·5) 말풍선 자리 ──
  let measureKey = '', normW = 0, normH = 0, sideW = 0, sideH = 0;
  let lockedKind = '', lockedSince = 0;
  let lastBubbleKey = '';

  function measure(b) {
    const key = [b.textContent, b.classList.contains('hint'), b.classList.contains('has-actions'), b.classList.contains('long'),
      b.classList.contains('voice-ask'), b.classList.contains('has-field'), innerWidth, innerHeight].join('|');
    if (key === measureKey) return;
    const hadSide = b.classList.contains('dc248-side');
    b.classList.remove('dc248-side');
    normW = b.offsetWidth; normH = b.offsetHeight;
    // 옆자리용: 몸 옆 빈 폭에 맞춰 좁힌 크기
    const pr = pet() ? pet().getBoundingClientRect() : null;
    const avail = pr && pr.width ? Math.max(96, Math.min(168, (innerWidth - (pr.width * 0.9)) / 2 - 14)) : 120;
    b.style.setProperty('--dc248-maxw', Math.round(avail) + 'px');
    b.classList.add('dc248-side');
    sideW = b.offsetWidth; sideH = b.offsetHeight;
    if (!hadSide) b.classList.remove('dc248-side');
    measureKey = key;
  }

  function placeBubbleOwn() {
    const b = bubbleEl();
    if (!b) return false;
    if (!b.classList.contains('show')) {
      b.classList.remove('dc248-sheet', 'dc248-side');
      document.body.classList.remove('dc248-card');
      return false;
    }
    if (!ownBubbleState()) {
      b.classList.remove('dc248-sheet', 'dc248-side');
      document.body.classList.remove('dc248-card');
      return false;
    }
    if (b.classList.contains('has-field')) { b.classList.remove('dc248-sheet', 'dc248-side'); document.body.classList.remove('dc248-card'); return false; }
    // 버튼 있는 카드(카운트다운·단축어 안내·메뉴)는 아래 고정 시트(독립 레이어)
    if (b.classList.contains('has-actions') || b.classList.contains('counting')) {
      b.classList.add('dc248-sheet');
      b.classList.remove('dc248-side');
      document.body.classList.add('dc248-card');
      lockedKind = ''; lastBubbleKey = '';
      return true;
    }
    b.classList.remove('dc248-sheet');
    document.body.classList.remove('dc248-card');

    const p = pet();
    if (!p) return true;
    const pr = p.getBoundingClientRect();
    if (pr.width < 8) return true;
    const box = bodyBox(pr);
    const vw = innerWidth, vh = innerHeight;
    const minY = topSafe() + 4, maxYEdge = vh - 8;

    measure(b);
    const pillEl = pill();
    const pillR = (ownPillState() && elVisible(pillEl)) ? rectOf(pillEl) : null;
    const plateEl = plate();
    const plateR = (plateEl && elVisible(plateEl)) ? rectOf(plateEl) : null;
    const badgeR = rectOf(document.getElementById('dc-version-badge'));

    const hard = [];
    hard.push({ l: box.l - 4, t: box.t - 4, r: box.r + 4, b: box.b + 4, w: 1000 });   // 몸
    if (pillR) hard.push({ l: pillR.l - 3, t: pillR.t - 3, r: pillR.r + 3, b: pillR.b + 3, w: 600 });
    if (plateR) hard.push({ l: plateR.l - 3, t: plateR.t - 3, r: plateR.r + 3, b: plateR.b + 3, w: 600 });
    if (badgeR) hard.push({ l: badgeR.l - 3, t: badgeR.t - 3, r: badgeR.r + 3, b: badgeR.b + 3, w: 600 });
    for (const o of obstacles()) hard.push(o);

    const lower = (box.t + box.b) / 2 > vh * 0.42;
    let bias = lower ? { above: 0, 'side-left': 1400, 'side-right': 1400, below: 3600 }
                     : { below: 0, 'side-left': 1000, 'side-right': 1000, above: 2400 };
    // v252: 이름 호출 "네!" 말풍선은 어디에 서 있든 답변 말풍선과 같은 머리 위(above) 앵커에 붙인다.
    if (b.classList.contains('dc252-nae')) bias = { above: -1000000000000, 'side-left': 1000, 'side-right': 1000, below: 2400 };
    const cands = [];
    // 머리 위: 이름표가 있으면 이름표 위로 붙인다(이름표와 겹치지 않게)
    const topEdge = plateR ? Math.min(box.t, plateR.t) : box.t;
    cands.push({ kind: 'above', w: normW, h: normH,
      x: clamp(box.cx - normW / 2, 8, Math.max(8, vw - 8 - normW)), y: topEdge - normH - 6 });
    // 몸 아래(알약이 있으면 알약 아래)
    const belowY = (pillR ? Math.max(box.b, pillR.b) : box.b) + 6;
    cands.push({ kind: 'below', w: normW, h: normH,
      x: clamp(box.cx - normW / 2, 8, Math.max(8, vw - 8 - normW)), y: belowY });
    // 옆(좁게 접음): 머리 높이. 알약과 닿으면 알약 바로 위로 올린다.
    const headY = box.t + box.h * 0.30;
    let sy = clamp(Math.round(headY - sideH / 2), minY, Math.max(minY, maxYEdge - sideH));
    if (pillR && sy + sideH > pillR.t - 4 && sy < pillR.b) sy = Math.max(minY, Math.round(pillR.t - 4 - sideH));
    cands.push({ kind: 'side-right', w: sideW, h: sideH, x: box.r + 8, y: sy });
    cands.push({ kind: 'side-left', w: sideW, h: sideH, x: box.l - 8 - sideW, y: sy });

    let best = null;
    for (const c of cands) {
      c.x = Math.round(clamp(c.x, 6, Math.max(6, vw - 6 - c.w)));
      c.y = Math.round(clamp(c.y, minY, Math.max(minY, vh - 6 - c.h)));
      const rc = { l: c.x, t: c.y, r: c.x + c.w, b: c.y + c.h };
      let score = bias[c.kind] || 0;
      for (const o of hard) {
        const oc = overlapPx(rc, o);
        if (oc > 0) score += oc * o.w;
      }
      if (c.x < 6 || c.x + c.w > vw - 6) score += 400000;
      if (c.y < minY - 1 || c.y + c.h > vh - 6) score += 400000;
      c.score = score;
      if (!best || score < best.score) best = c;
    }
    // 되돌림 방지: 직전 자리가 거의 똑같이 괜찮으면 유지한다
    const prev = cands.find((c) => c.kind === lockedKind);
    if (prev && prev.score <= best.score + 12000) best = prev;

    const side = best.kind === 'side-left' || best.kind === 'side-right';
    b.classList.toggle('dc248-side', side);
    b.classList.toggle('below', best.kind === 'below');
    b.classList.toggle('side-left', best.kind === 'side-left');
    b.classList.toggle('side-right', best.kind === 'side-right');
    b.classList.remove('fixed', 'edge-left', 'edge-right', 'above');
    if (best.kind !== lockedKind) { lockedKind = best.kind; lockedSince = performance.now(); }

    const sr = document.getElementById('stage').getBoundingClientRect();
    const bx = Math.round(best.x - sr.left), by = Math.round(best.y - sr.top);
    const key = bx + ',' + by + ',' + best.kind;
    if (key !== lastBubbleKey) {
      lastBubbleKey = key;
      b.style.setProperty('--bx', bx + 'px');
      b.style.setProperty('--by', by + 'px');
      if (side) {
        const ty = Math.round(clamp(headY - best.y, 16, Math.max(16, best.h - 16))) + 'px';
        b.style.setProperty('--tail-y', ty);
      } else {
        const tx = Math.round(clamp(box.cx - best.x, 16, Math.max(16, best.w - 16))) + 'px';
        b.style.setProperty('--tail-x', tx);
      }
    }
    return true;
  }

  // 빠른 버튼 6종: 입력창이 열려 있는 동안 매 프레임 입력창 실측 위치 바로 위(8px)에 붙인다 (fix247에서 통합)
  function placeQuick() {
    const q = qa(), a = askEl();
    if (!q || !a) return;
    const b = document.body.classList;
    if (!q.classList.contains('open') || !(b.contains('show-ask') || b.contains('typing'))) return;
    const ar = a.getBoundingClientRect();
    if (ar.height < 4) return;
    const h = q.offsetHeight || 46;
    const top = Math.max(8, Math.round(ar.top - h - 8));
    const key = top + ':' + h;
    if (key !== lastQaKey) {
      lastQaKey = key;
      q.style.top = top + 'px';
      q.style.bottom = 'auto';
    }
  }

  function syncVersionBadge() {
    try {
      const v = window.__DONGCHIMI_VERSION__;
      const bd = document.getElementById('dc-version-badge');
      if (v && bd && bd.textContent !== 'v' + v) bd.textContent = 'v' + v;
    } catch (e) { /* 무시 */ }
  }

  let frameCount = 0;
  function step() {
    if (!document.hidden) {
      try {
        const p = pet();
        if (p) {
          const pr = p.getBoundingClientRect();
          if (pr.width > 4) {
            const box = bodyBox(pr);
            placePlate(pr, box);
            placePill(pr, box);
            syncVersionBadge();
          }
        }
        placeBubbleOwn();
        placeQuick();
        if ((++frameCount % 45) === 0) dedupe();
      } catch (e) { /* 한 프레임 실패해도 다음 프레임에 다시 */ }
    }
    requestAnimationFrame(step);
  }

  // app.js placeBubble 맨 앞에서 부른다: 여기서 처리하면 true
  window.__fix248 = { version: 248, placeBubble: placeBubbleOwn, ownsPill: ownPillState, ownsPlate: ownPlateState };

  // app.js tick보다 뒤 순서로 돈다: load 뒤 고리를 건다(같은 프레임에 이어 돌아 #pet transform을 쓴 직후에 읽는다)
  function start() { resetCache(); requestAnimationFrame(step); }
  if (document.readyState === 'complete') setTimeout(start, 0);
  else addEventListener('load', () => setTimeout(start, 0), { once: true });
})();
