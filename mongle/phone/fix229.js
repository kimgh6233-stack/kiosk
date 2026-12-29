// v229: 아이폰 동치미(대파AI) 버그 수정 — 폴더 열기·닫기 뒤 캐릭터 소실, 알약 분리,
// 회색 사각형 잔상, 하단 접근성 버튼·자막 바의 독 가림.
//
// 원인(확인한 것):
//  1) 폴더를 열면 fix195의 옛 규칙(body.folder-open #pet { transform: translate(-36vw,32vh) scale(.6) })이
//     캐릭터를 화면 왼쪽 밖으로 보냈고, fix204/fix201/fix200/fix198의 "화면 밖이면 안으로" 보정이
//     #pet에 left/top(px, fix204는 !important)을 인라인으로 넣었다. #pet은 position:relative라서
//     그 left/top이 relative 오프셋으로 남아, 폴더를 닫아도 캐릭터가 화면 오른쪽·아래 밖에 머물렀다.
//     (알약은 화면 안으로 clamp되어 혼자 남고, 알약만 캐릭터의 보이지 않는 좌표를 따라다녔다.)
//  2) 알약 자리를 app.js·fix194·fix195·fix200·fix204·fix215·fix216이 서로 다른 방식(transform, left/bottom,
//     translate -50%, position:fixed !important)으로 매 프레임 덮어써, 옛 규칙이 이기는 순간마다
//     알약이 발 밑을 떠 다른 자리에 붙었다. (같은 인라인 style.transform은 나중에 쓴 쪽이 이기므로
//     !important 인라인만으로는 못 막는다 → 여기서는 CSS 변수 + 시트 !important 로 자리를 고정한다.)
//  3) 빈 화면을 누르면 캐릭터가 도착하며 만들던 .block-hit 회색 사각형 테두리(톡 치기 표시)가
//     캐릭터가 떠난 자리에 0.3초 넘게 남아 이동 잔상처럼 보였다.
//  4) 접근성 버튼(78px)·자막 바가 safe-area 여백까지 더해져 위로 올라와 화면 맨 아래 독 아이콘을 덮었다.
//
// 이 파일은 가장 마지막에 읽히며, 알약 자리와 캐릭터 복귀 보정은 이 파일 하나가 맡는다.
// 화면 UX 방식(걷기·말풍선·폴더·입력 카드)은 바꾸지 않는다.
(() => {
  if (window.__fix229) return;
  window.__fix229 = true;
  const $ = (s) => document.querySelector(s);
  const html = document.documentElement;
  html.classList.add('dc229');

  const style = document.createElement('style');
  style.id = 'dc229-style';
  style.textContent = `
    /* 캐릭터 자리는 app.js의 transform 하나만 쓴다. 옛 스크립트가 남긴 relative left/top을 막는다.
       (translate는 입력 카드가 열릴 때 fix216이 캐릭터를 카드 위로 올리는 데 쓰므로 건드리지 않는다) */
    html.dc229 #pet{left:0 !important;top:0 !important}
    /* 톡 치기 회색 사각형 테두리(.block-hit) 잔상 제거 — 물결·몸 반응은 그대로 둔다 */
    html.dc229 .block-hit{display:none !important}
    /* 알약 껍데기: 위치 기준을 항상 (0,0)으로 고정하고, 자리는 --dc229-x/y 하나로만 정한다 */
    html.dc229 #guide-pill{
      position:fixed !important;left:0 !important;top:0 !important;right:auto !important;bottom:auto !important;
      margin:0 !important;translate:none !important;z-index:9998 !important;
      width:max-content !important;min-width:0 !important;max-width:calc(100vw - 16px) !important;
      min-height:26px !important;max-height:32px !important;flex:none !important;
      box-sizing:border-box !important;overflow:hidden !important;white-space:nowrap !important;line-height:1.25 !important;
    }
    /* 알약을 이 파일이 맡는 동안(입력 카드가 열리면 fix216에 넘긴다): 자리·표시를 시트 !important로 고정 */
    html.dc229.dc229-pill-own #guide-pill{
      transform:translate3d(var(--dc229-x,8px),var(--dc229-y,100px),0) !important;
      display:inline-flex !important;visibility:visible !important;opacity:1 !important;pointer-events:auto !important;
    }
    html.dc229.dc229-pill-own #guide-pill.dc229-pill-hidden{display:none !important;transform:none !important}
    /* 하단 접근성 버튼·자막 바: 독 아이콘 아래 홈 인디케이터 띠로 내리고 슬림하게 (모바일 폭) */
    @media (max-width:759px){
      html.dc229 #daepa-a11y-btn{
        left:calc(6px + env(safe-area-inset-left)) !important;bottom:2px !important;
        width:44px !important;min-width:44px !important;height:44px !important;min-height:44px !important;
        padding:0 !important;justify-content:center !important;
      }
      html.dc229 #daepa-a11y-btn span{display:none !important}
      html.dc229 #daepa-caption{
        left:auto !important;right:calc(6px + env(safe-area-inset-right)) !important;bottom:2px !important;
        transform:none !important;width:auto !important;min-width:0 !important;max-width:min(62vw,236px) !important;
        padding:3px 8px !important;border-radius:9px !important;border-width:1px !important;
        font:700 11px/1.28 system-ui,-apple-system,sans-serif !important;text-align:center !important;
        max-height:32px !important;overflow:hidden !important;display:block !important;
        background:rgba(0,0,0,.76) !important;box-shadow:0 4px 12px rgba(0,0,0,.28) !important;
      }
      html.dc229 #daepa-caption[hidden]{display:none !important}
      /* 큰 글씨 모드에서는 읽기 쉬운 크기와 44px 터치 영역을 지킨다 */
      html.daepa-large-text.dc229 #daepa-caption{
        font-size:13px !important;line-height:1.3 !important;max-height:38px !important;max-width:min(70vw,270px) !important;
      }
    }
  `;
  document.head.appendChild(style);

  const pet = $('#pet');
  const pill = $('#guide-pill');
  const body = document.body;

  const HIDE_PET_CLASSES = ['folder-open', 'folder-opening', 'sensitive-folder'];
  const HIDE_PILL_CLASSES = ['folder-open', 'folder-opening', 'sensitive-folder', 'settings-open'];
  const INPUT_CLASSES = ['show-ask', 'typing', 'keyboard-open'];
  const hasAny = (list) => list.some((c) => body.classList.contains(c));

  function visibleEl(sel) {
    const el = $(sel);
    if (!el || el.hidden) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  }
  function folderReallyOpen() {
    if (body.classList.contains('folder-open') || body.classList.contains('folder-opening')) return true;
    const ov = $('#folder-overlay');
    if (!ov || ov.hidden) return false;
    const cs = getComputedStyle(ov);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }

  // v230: 매 프레임 전체 측정이 렉 원인이었다. 하단 한계·안내 화면 표시는
  // 상태가 바뀔 때만 다시 재고, 캐릭터 좌표가 안 바뀐 프레임은 건너뛴다.
  let cachedLimit = 0, cachedLimitAt = 0, cachedGuide = false, cachedGuideAt = 0;
  let lastPetKey = '', lastBodyClass = '';
  function guideVisible() {
    const now = performance.now();
    if (now - cachedGuideAt < 500) return cachedGuide;
    cachedGuideAt = now;
    cachedGuide = visibleEl('#onboarding') || visibleEl('#download-sheet');
    return cachedGuide;
  }

  // 폴더를 닫은 뒤 남는 '숨김'·'오프셋' 흔적을 지운다(캐릭터 소실의 원인).
  function healPet(full) {
    if (!pet) return;
    // 옛 보정 스크립트(fix198·fix200·fix201·fix207)가 position:relative인 #pet에 남긴 left/top 제거
    if (pet.style.left) pet.style.removeProperty('left');
    if (pet.style.top) pet.style.removeProperty('top');
    if (html.classList.contains('dc197-folder-open') && !folderReallyOpen()) html.classList.remove('dc197-folder-open');
    // fix215의 이동 애니메이션이 중간에 끊겨 visibility:hidden이 남은 경우(폴더·외부 앱 전환 중이 아닐 때)
    if (pet.style.visibility === 'hidden' && !hasAny(HIDE_PET_CLASSES) && !html.classList.contains('dc198-away')) {
      pet.style.visibility = '';
    }
    // 숨김/잔상용 사각형이 남아 있으면 지운다(전체 문서 탐색이라 상태 변경 때만)
    if (full) document.querySelectorAll('.block-hit').forEach((n) => n.remove());
  }

  let mode = '';     // '' | 'hidden' | 'shown' | 'input'
  let lastKey = '';
  let pillW = 0, pillH = 0;

  function setOwn(on) {
    if (on) html.classList.add('dc229-pill-own');
    else html.classList.remove('dc229-pill-own');
  }

  function bottomLimit() {
    const now = performance.now();
    if (cachedLimit && now - cachedLimitAt < 500) return cachedLimit;
    let top = innerHeight - 6;
    for (const sel of ['#daepa-a11y-btn', '#daepa-caption']) {
      const el = $(sel);
      if (!el || el.hidden) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width > 1 && r.height > 1 && r.top < top) top = r.top;
    }
    cachedLimit = top - 4; cachedLimitAt = now;
    return cachedLimit;
  }

  function hidePill() {
    if (!pill) return;
    if (mode === 'hidden') return;
    mode = 'hidden'; lastKey = '';
    setOwn(true);
    pill.classList.remove('dc229-pill-shown');
    pill.classList.add('dc229-pill-hidden');
  }

  function placePill() {
    if (!pet || !pill) return;
    // v248: screen-mode 홈에서는 fix248 한 곳만 알약 자리를 정한다. 여기는 손을 떼고 우리 표시를 끈다.
    if (window.__fix248 && window.__fix248.ownsPill && window.__fix248.ownsPill()) {
      if (mode !== 'ours') { mode = 'ours'; lastKey = ''; setOwn(false); pill.classList.remove('dc229-pill-hidden', 'dc229-pill-shown'); }
      return;
    }
    // 입력 카드가 열린 동안은 v216(fix216)이 입력칸 위 알약 자리를 맡는다. 여기서는 손을 뗀다.
    if (hasAny(INPUT_CLASSES) && !hasAny(['folder-open', 'folder-opening', 'sensitive-folder', 'settings-open'])) {
      if (mode !== 'input') {
        mode = 'input'; lastKey = '';
        setOwn(false);
        pill.classList.remove('dc229-pill-hidden', 'dc229-pill-shown');
      }
      return;
    }
    if (hasAny(HIDE_PILL_CLASSES) || guideVisible()) { hidePill(); return; }
    const csPet = getComputedStyle(pet);
    const pr = pet.getBoundingClientRect();
    if (csPet.visibility === 'hidden' || csPet.display === 'none' || pr.width < 2 || pr.height < 2) { hidePill(); return; }

    if (mode !== 'shown') {
      mode = 'shown'; lastKey = '';
      setOwn(true);
      pill.classList.remove('dc229-pill-hidden');
      pill.classList.add('dc229-pill-shown');
      pillW = 0;   // 보이기 상태에서 다시 잰다
    }
    if (!pillW) { pillW = pill.offsetWidth || 168; pillH = pill.offsetHeight || 28; }
    const maxW = Math.max(120, innerWidth - 16);
    if (pillW > maxW) pillW = maxW;
    pillH = Math.min(Math.max(pillH || 28, 24), 34);

    // 몸 중심 아래(발 밑)가 기본 자리. 아래에 자리가 없으면(하단 버튼·자막 바·화면 끝) 머리 위로 올린다.
    let left = Math.round(pr.left + pr.width / 2 - pillW / 2);
    left = Math.max(8, Math.min(innerWidth - pillW - 8, left));
    const limit = bottomLimit();
    let top = Math.round(pr.bottom + 4);
    if (top + pillH > limit) {
      const above = Math.round(pr.top - pillH - 6);
      if (above >= 8) top = above;
      else top = Math.max(8, Math.min(limit - pillH, top));
    }
    top = Math.max(8, Math.min(innerHeight - pillH - 8, top));
    const key = left + ':' + top;
    if (key === lastKey) return;
    lastKey = key;
    pill.style.setProperty('--dc229-x', left + 'px');
    pill.style.setProperty('--dc229-y', top + 'px');
  }

  function frame() {
    try {
      const petKey = pet ? (pet.style.transform + '|' + pet.style.translate) : '';
      const bodyClass = body.className;
      if (petKey !== lastPetKey || bodyClass !== lastBodyClass) {
        lastPetKey = petKey; lastBodyClass = bodyClass;
        healPet(false); placePill();
      }
    } catch (e) { /* 한 프레임 실패해도 다음 프레임에 다시 */ }
    requestAnimationFrame(frame);
  }
  // 상태가 안 바뀌어도 숨김 흔적·하단 한계는 1초에 한 번만 다시 확인한다.
  setInterval(() => {
    if (document.hidden) return;
    cachedLimit = 0; cachedGuideAt = 0; lastKey = '';
    try { healPet(true); placePill(); } catch (e) {}
  }, 1000);
  requestAnimationFrame(frame);

  addEventListener('resize', () => { pillW = 0; pillH = 0; lastKey = ''; cachedLimit = 0; lastPetKey = ''; });
  addEventListener('orientationchange', () => { pillW = 0; pillH = 0; lastKey = ''; });
  document.addEventListener('visibilitychange', () => { lastKey = ''; pillW = 0; });

  // 폴더가 닫히는 순간 바로 캐릭터를 되돌린다(다음 rAF까지 기다리지 않는다)
  if (window.MutationObserver) {
    new MutationObserver(() => { cachedLimit = 0; cachedGuideAt = 0; lastPetKey = ''; try { healPet(true); } catch (e) {} })
      .observe(body, { attributes: true, attributeFilter: ['class'] });
    const ov = $('#folder-overlay');
    if (ov) new MutationObserver(() => { lastPetKey = ''; try { healPet(true); } catch (e) {} }).observe(ov, { attributes: true, attributeFilter: ['hidden'] });
  }
})();
