// v218: 알약 크기 고정(너비 글자만큼, 높이 26~32px, right·bottom 해제). 입력 카드에서도 세로로 늘어나지 않는다.
// v217: 알약 표시 제어 충돌 수정. v216에서는 첫 안내·폴더·설정에서
// 인라인 display !important가 남아 숨김 규칙을 이겨 알약이 겹쳐 보일 수 있었고,
// 입력 카드에서는 fix215가 인라인 표시를 지워 알약이 깜빡였다.
// 이제 숨겨야 하는 상태에서는 인라인 표시를 직접 풀고, 입력 중에는 이 파일만 맡는다.
// v216: 클라우드 검토 수정.
// 1) 실제 앱 목록 기본값은 app.js에서 제거했다. 여기서는 저장값 없는 새 브라우저의
//    설정 입력칸이 빈칸으로 남는지 한 번 더 지킨다.
// 2) API 키 입력칸은 index에서 숨겼고, 자유 대화는 서버 중계 준비 중으로 안내한다.
// 4) 알약은 발 기준선 아래에 두고, 입력 카드가 열리면 루나와 알약을 카드 위 빈 곳으로 옮긴다.
// 6) 첫 안내의 긴 사용법은 접어 두고, 설정의 사용법 다시 보기에서 펼친다.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix216) return;
  window.__fix216 = true;
  const VERSION = Number(window.__DONGCHIMI_VERSION__ || 218);
  const $ = (s) => document.querySelector(s);

  const style = document.createElement('style');
  style.id = 'dc216-cloud-review';
  style.textContent = `
    html body #listen-state{
      left:calc(50% - 26px) !important;
      max-width:calc(100vw - 118px) !important;
    }
    html body.dc216-guide-open #guide-pill{
      display:none !important; visibility:hidden !important; opacity:0 !important;
      pointer-events:none !important;
    }
    html body.dc216-input-open #guide-pill{
      display:inline-flex !important; visibility:visible !important; opacity:1 !important;
      pointer-events:auto !important; z-index:10005 !important;
      width:max-content !important;min-width:0 !important;max-width:calc(100vw - 16px) !important;height:auto !important;min-height:26px !important;max-height:32px !important;right:auto !important;bottom:auto !important;align-self:flex-start !important;flex:none !important;line-height:1.25 !important;box-sizing:border-box !important;overflow:hidden !important;
    }
    #onboarding-guide{margin-top:14px}
    #onboarding-guide summary{
      min-height:44px; display:flex; align-items:center; cursor:pointer;
      font-weight:700; color:#ffb59d;
    }
    #default-home .ic{font-size:25px}
  `;
  document.head.appendChild(style);

  function syncVersion() {
    const label = 'v' + VERSION;
    for (const id of ['dc-version-badge', 'ver']) {
      const el = document.getElementById(id);
      if (el && el.textContent !== label) el.textContent = label;
    }
  }

  // 저장된 사용자 폴더가 없을 때만 기본값 노출을 막는다.
  // 영상을 직접 고른 뒤에는 읽은 내용을 지우지 않는다.
  let videoImportStarted = false;
  let videoReviewEdited = false;
  const videoFile = $('#video-file');
  const videoReview = $('#video-review');
  if (videoFile) videoFile.addEventListener('change', () => { videoImportStarted = true; }, true);
  if (videoReview) videoReview.addEventListener('input', () => { videoReviewEdited = true; });
  function guardVideoReview() {
    if (!videoReview || videoImportStarted || videoReviewEdited) return;
    let saved = null;
    try { saved = localStorage.getItem('dongchimi.videoFolders'); } catch { saved = null; }
    if (!saved && videoReview.value) videoReview.value = '';
  }

  function guardKey() {
    const key = $('#key');
    if (key && key.value) key.value = '';
    try {
      localStorage.removeItem('mongle.key');
      sessionStorage.removeItem('mongle.key');
    } catch { /* 저장소 접근 실패는 무시한다 */ }
  }

  const guide = $('#onboarding-guide');
  const showGuide = $('#show-guide');
  if (showGuide && guide) {
    showGuide.addEventListener('click', () => { guide.open = true; }, true);
  }

  const onboarding = $('#onboarding');
  const downloadSheet = $('#download-sheet');
  function guideOpen() {
    return !!((onboarding && !onboarding.hidden) ||
      (downloadSheet && !downloadSheet.hidden));
  }

  let petDy = 0;
  let lastPillKey = '';
  let rafPending = false;

  function visibleRect(el) {
    if (!el || el.hidden) return null;
    const r = el.getBoundingClientRect();
    return r.width && r.height ? r : null;
  }

  function placePillAndPet() {
    rafPending = false;
    if (document.hidden) return;
    syncVersion();
    guardVideoReview();
    guardKey();

    const body = document.body;
    const pet = $('#pet');
    const pill = $('#guide-pill');
    if (!pet || !pill) return;

    const isGuide = guideOpen();
    body.classList.toggle('dc216-guide-open', isGuide);

    const inputOpen = body.classList.contains('show-ask') ||
      body.classList.contains('typing') ||
      body.classList.contains('keyboard-open');
    body.classList.toggle('dc216-input-open', inputOpen && !isGuide);

    if (isGuide) {
      // 인라인 !important가 남으면 숨김 규칙을 이기므로 직접 푼다.
      pill.style.removeProperty('display');
      pill.style.removeProperty('visibility');
      pill.style.removeProperty('opacity');
      if (petDy) { pet.style.translate = ''; petDy = 0; }
      lastPillKey = '';
      return;
    }

    // v230: 평소 알약 자리는 fix229가 맡는다. 입력·안내·숨김 상태가 아니면
    // 매 프레임 측정하지 않고 바로 돌아가 렉을 줄인다.
    const hardHiddenPre = body.classList.contains('folder-open') ||
      body.classList.contains('folder-opening') ||
      body.classList.contains('settings-open') ||
      body.classList.contains('sensitive-folder');
    if (!inputOpen && !isGuide && !hardHiddenPre) {
      if (petDy) { pet.style.translate = ''; petDy = 0; }
      return;
    }
    const hardHidden = body.classList.contains('folder-open') ||
      body.classList.contains('folder-opening') ||
      body.classList.contains('settings-open') ||
      body.classList.contains('sensitive-folder');
    if (hardHidden) {
      pill.style.removeProperty('display');
      pill.style.removeProperty('visibility');
      pill.style.removeProperty('opacity');
      if (petDy) { pet.style.translate = ''; petDy = 0; }
      lastPillKey = '';
      return;
    }

    const vv = window.visualViewport;
    const viewportTop = vv ? vv.offsetTop : 0;
    const viewportHeight = vv ? vv.height : innerHeight;
    const viewportBottom = viewportTop + viewportHeight;
    // v218: 입력 카드 상태에서도 인라인 height·bottom 잔재를 풀고 크기 상한을 지킨다.
    for (const prop of ['width', 'height', 'right', 'bottom']) {
      if (pill.style.getPropertyValue(prop)) pill.style.removeProperty(prop);
    }
    const pillW = Math.min(pill.offsetWidth || 168, Math.max(120, innerWidth - 16));
    const pillH = Math.min(Math.max(pill.offsetHeight || 28, 26), 32);

    const petRect = pet.getBoundingClientRect();
    if (!petRect.width || !petRect.height) return;
    const baseBottom = petRect.bottom - petDy;
    const baseCenter = petRect.left + petRect.width / 2;

    let desiredBottom;
    if (inputOpen) {
      const quick = visibleRect($('#quick-actions.open')) || visibleRect($('#quick-actions'));
      const ask = visibleRect($('#ask'));
      const cardTop = quick ? quick.top : (ask ? ask.top : viewportBottom - 120);
      desiredBottom = cardTop - pillH - 14;
    } else {
      desiredBottom = Math.min(baseBottom, viewportBottom - pillH - 12);
    }
    desiredBottom = Math.max(viewportTop + 132, desiredBottom);

    const nextDy = Math.round(desiredBottom - baseBottom);
    if (nextDy !== petDy) {
      petDy = nextDy;
      pet.style.translate = petDy ? `0px ${petDy}px` : '';
    }

    const left = Math.max(8, Math.min(innerWidth - pillW - 8, baseCenter - pillW / 2));
    const top = Math.max(viewportTop + 8,
      Math.min(viewportBottom - pillH - 8, desiredBottom + 4));
    const key = [Math.round(left), Math.round(top), inputOpen ? 1 : 0].join(':');
    pill.style.setProperty('display', 'inline-flex', 'important');
    pill.style.setProperty('visibility', 'visible', 'important');
    pill.style.setProperty('opacity', '1', 'important');
    if (key !== lastPillKey) {
      lastPillKey = key;
      pill.style.transform = `translate3d(${Math.round(left)}px,${Math.round(top)}px,0)`;
    }
  }

  function schedule() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(placePillAndPet);
  }

  new MutationObserver(schedule).observe(document.body, {
    attributes: true, attributeFilter: ['class'],
  });
  // v230: #pet style은 이동마다 바뀌어 프레임마다 재계산을 불렀다. 감시에서 뺀다.
  for (const el of [onboarding, downloadSheet, $('#quick-actions'), $('#ask')]) {
    if (el) new MutationObserver(schedule).observe(el, {
      attributes: true, attributeFilter: ['hidden', 'class', 'style'],
    });
  }
  ['resize', 'orientationchange', 'pageshow', 'focus'].forEach((name) => {
    window.addEventListener(name, schedule);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', schedule);
    window.visualViewport.addEventListener('scroll', schedule);
  }
  document.addEventListener('click', schedule, true);
  setInterval(schedule, 500);
  schedule();
})();
