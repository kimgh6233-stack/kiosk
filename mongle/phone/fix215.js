// v215: v214가 자기 자신을 새 버전으로 오인해 캐시를 비우고 다시 여는 문제를 고친다.
//
// 원인으로 확인한 것:
// 1) fix214.js 안의 CURRENT가 213으로 남아 있어, 원격 v214를 볼 때마다
//    "새 버전"으로 판단해 60초 확인·화면 복귀 때마다 캐시 삭제와
//    서비스워커 해제 후 재로딩을 시도했다(세션당 최대 3회). 그때마다
//    화면이 다시 열리고 알약·움직임이 끊겨 렉처럼 보였다.
//    v215는 CURRENT를 215로 맞추고, 업데이트 확인이 중간에 끝나도
//    checking 잠금이 풀리게 finally로 정리한다(안 풀리면 같은 화면에서
//    이후 새 버전을 영영 확인하지 못한다).
// 2) 옛 sw.js?v=213을 먼저 등록하던 코드를 걷어내고 sw.js?v=215 하나만 등록한다.
// 3) 금융·전화·결제 안내가 기기 기본 목소리로 말하던 것을 말풍선만으로 바꿨다.
//    캐릭터 목소리는 만든 목소리 하나로 유지한다.
// v214의 알약 표시·크기 고정·폴더 이동 규칙은 그대로 유지한다.
// 금융·전화·결제 앱은 열지 않고 직접 누르기 안내만 한다.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix215) return;
  window.__fix215 = true;
  // v221: index의 버전 변수와 app.js?v=가 어긋나면(예: 변수 219, app.js 220)
  // 자기 자신을 새 버전으로 오인해 1분마다 캐시를 비우고 다시 여는 루프가 생겼다.
  // 둘 중 큰 값을 현재 버전으로 삼아 표기 불일치가 있어도 재로딩 루프가 안 생기게 한다.
  const __scriptVer = (() => {
    const el = document.querySelector('script[src*="app.js?v="]');
    const m = el && String(el.getAttribute('src')).match(/app\.js\?v=(\d+)/);
    return m ? Number(m[1]) : 0;
  })();
  const CURRENT = Math.max(Number(window.__DONGCHIMI_VERSION__ || 0), __scriptVer, 218);
  const $ = (s) => document.querySelector(s);
  const PET_W = 104, PET_H = 120, BODY_H = 106, BODY_MAX_W = 118, QUAD_W = 118;
  const norm = (s) => String(s || '').toLowerCase().replace(/[\s.·_-]/g, '');
  const SENSITIVE = /(토스|toss|mpop|엠팝|삼성증권|금융|은행|뱅크|뱅킹|증권|카드|결제|송금|이체|계좌|잔액|페이|지갑|월렛|농협|신협|수협|미래에셋|키움|업비트|빗썸|코인원|보험|연금|신한|국민|우리은행|하나은행|기업은행|카카오뱅크|케이뱅크|홈택스|정부24|주식|코인|대출|적금|예금|펀드|wallet|bank|payment|securities|finance|invest|trading|crypto|paypal|전화|통화|phone|call)/i;

  const style = document.createElement('style');
  style.id = 'dc215-fixed-size-pill';
  style.textContent = `
    html body #pet, html body.page-open #pet, html body.bubble-open #pet,
    html body.folder-open #pet, html body.folder-opening #pet,
    html body.show-ask #pet, html body.typing #pet, html body.keyboard-open #pet,
    html body.settings-open #pet, html body.screen-mode #pet,
    html body.device-frame-on #pet, html body.sensitive-folder #pet {
      width:${PET_W}px !important; height:${PET_H}px !important;
      min-width:${PET_W}px !important; min-height:${PET_H}px !important;
      max-width:${PET_W}px !important; max-height:${PET_H}px !important;
      aspect-ratio:auto !important; scale:1 !important;
      transform-origin:50% 100% !important; overflow:visible !important;
    }
    html body.folder-open #pet{z-index:9997 !important}
    #ver-badge,#dongchimi-ver{display:none !important}
    html body #guide-pill,html body.page-open #guide-pill,html body.bubble-open #guide-pill,
    html body.wait-tap #guide-pill,html body.picking #guide-pill,html body.carrying #guide-pill,
    html body.screen-mode #guide-pill,html body.device-frame-on #guide-pill,
    html body.layout-dragging #guide-pill{display:inline-flex !important;visibility:visible !important;opacity:1 !important;
      width:max-content !important;min-width:0 !important;max-width:calc(100vw - 16px) !important;height:auto !important;min-height:26px !important;max-height:32px !important;right:auto !important;bottom:auto !important;align-self:flex-start !important;flex:none !important;line-height:1.25 !important;box-sizing:border-box !important;overflow:hidden !important;}
    html body.folder-open #guide-pill,html body.folder-opening #guide-pill,html body.settings-open #guide-pill,
    html body.sensitive-folder #guide-pill{display:none !important}
    html body #dc-version-badge{display:block !important;visibility:visible !important;opacity:1 !important}
    html body #flip, html body #hop {
      width:100% !important; height:100% !important;
      min-width:100% !important; min-height:100% !important;
      max-width:100% !important; max-height:100% !important;
      scale:1 !important; overflow:visible !important;
    }
    html body #pet #hop img.mongle-img, html body #pet #hop img.mongle-img.quad {
      position:absolute !important;
      object-fit:fill !important; object-position:50% 100% !important;
      max-width:none !important; max-height:none !important;
      min-width:0 !important; min-height:0 !important;
      scale:1 !important; animation:none !important;
    }
    #folder-overlay{z-index:9000 !important}
    .dc215-mark{position:fixed;left:0;top:0;z-index:10001;border:3px solid #e4572e;border-radius:20px;
      pointer-events:none;box-shadow:0 0 0 3px rgba(255,255,255,.9)}
    .dc215-luna{position:fixed;left:0;top:0;z-index:10002;pointer-events:none;object-fit:contain;
      width:${PET_W}px;height:${PET_H}px;will-change:transform}
    .dc215-ripple{position:fixed;left:0;top:0;z-index:10003;width:18px;height:18px;margin:-9px 0 0 -9px;
      border:3px solid #fff;border-radius:50%;pointer-events:none;box-shadow:0 0 0 2px rgba(228,87,46,.85)}
    .folder-item.dc215-pressed{transform:scale(.9) !important;transition:transform 120ms ease-out !important}
    #bubble.dc215{max-width:min(230px,calc(100vw - 28px)) !important;z-index:10004 !important;pointer-events:none !important}
    #bubble.dc215 #bubble-actions button{pointer-events:auto !important;min-height:36px}
    /* 움직임 부드럽게: 프레임이 한 번 늦어도 위치가 툭 튀지 않게 짧게 이어 준다.
       끌고 있는 동안에는 손가락을 그대로 따라가야 하므로 전환을 끈다. */
    html body #pet,html body #pet.walking{transition:none !important;will-change:transform}
    html body.carrying #pet,html body.layout-dragging #pet{transition:none !important}
    html body #guide-pill{transition:none !important;will-change:transform}
    html body #bubble{transition:opacity 160ms ease !important;will-change:transform}
    html body #hop{will-change:transform}
    html body #hop .face-pop{animation:none !important}
    @media (prefers-reduced-motion:reduce){
      html body #pet.walking,html body #guide-pill,html body #bubble{transition:none !important}
    }
  `;
  document.head.appendChild(style);

  // ---- 버전 표시: 정적 배지를 확인만 하고, 옛 배지 문구는 현재 버전으로 맞춘다 ----
  function badge() {
    const b = document.getElementById('dc-version-badge');
    const label = 'v' + CURRENT;
    if (b) {
      if (b.textContent !== label) b.textContent = label;
      b.style.setProperty('display', 'block', 'important');
      b.style.setProperty('visibility', 'visible', 'important');
      b.style.setProperty('opacity', '1', 'important');
    }
    for (const id of ['ver-badge', 'ver']) {
      const v = document.getElementById(id);
      if (v && v.textContent !== label) v.textContent = label;
    }
  }

  // ---- 그림 몸 실측: 그림이 바뀔 때만 재고 맞춘다(반복 타이머 없음) ----
  const bboxCache = new Map();
  const analyzing = new Set();
  const srcKey = (src) => src.length + ':' + src.slice(0, 64) + ':' + src.slice(-64);

  function analyze(img) {
    const src = img.currentSrc || img.src;
    if (!src) return;
    const key = srcKey(src);
    if (bboxCache.has(key) || analyzing.has(key)) return;
    analyzing.add(key);
    const probe = new Image();
    probe.onload = () => {
      try {
        const nw = probe.naturalWidth, nh = probe.naturalHeight;
        if (!nw || !nh) throw new Error('no size');
        const scale = Math.min(1, 256 / Math.max(nw, nh));
        const w = Math.max(1, Math.round(nw * scale));
        const h = Math.max(1, Math.round(nh * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(probe, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h).data;
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 12) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX < 0) throw new Error('empty');
        bboxCache.set(key, {
          aspect: nw / nh,
          left: minX / w, top: minY / h,
          width: (maxX - minX + 1) / w, height: (maxY - minY + 1) / h,
        });
      } catch (e) {
        bboxCache.set(key, null);
      }
      analyzing.delete(key);
      fitCurrentImage();
    };
    probe.onerror = () => { bboxCache.set(key, null); analyzing.delete(key); };
    probe.src = src;
  }

  function fitImage(img) {
    const src = img.currentSrc || img.src;
    if (!src) return;
    const box = bboxCache.get(srcKey(src));
    if (box === undefined) { analyze(img); return; }
    if (!box) return;
    const quad = img.classList.contains('quad') || String(img.dataset.key || '').startsWith('quad-');
    let bodyH = BODY_H;
    let bodyW = bodyH * (box.width / box.height) * box.aspect;
    if (quad) {
      bodyW = QUAD_W;
      bodyH = bodyW / ((box.width / box.height) * box.aspect);
    } else if (bodyW > BODY_MAX_W) {
      bodyW = BODY_MAX_W;
      bodyH = bodyW / ((box.width / box.height) * box.aspect);
    }
    const elH = bodyH / box.height;
    const elW = elH * box.aspect;
    const left = PET_W / 2 - (box.left * elW + bodyW / 2);
    const top = PET_H - (box.top * elH + bodyH);
    const set = (prop, value) => {
      const v = Math.round(value * 10) / 10 + 'px';
      if (img.style.getPropertyValue(prop) !== v) img.style.setProperty(prop, v, 'important');
    };
    set('width', elW); set('height', elH); set('left', left); set('top', top);
    img.style.setProperty('right', 'auto', 'important');
    img.style.setProperty('bottom', 'auto', 'important');
  }

  let lastImgSrc = '';
  function fitCurrentImage() {
    const img = $('#hop img.mongle-img');
    if (!img) return;
    const src = img.currentSrc || img.src || '';
    if (src === lastImgSrc && bboxCache.has(srcKey(src))) return;
    lastImgSrc = src;
    fitImage(img);
  }

  // ---- 알약 자리: 몸 중심 아래, transform만, 값이 바뀔 때만 쓴다 ----
  let pillW = 0, pillH = 0, lastPillKey = '', rafPending = false;
  // v217: 입력 카드(show-ask·typing·keyboard-open)와 첫 안내에서는 fix216이
  // 알약 자리를 맡는다. 여기서 인라인 표시를 지우면 두 코드가 번갈아 지웠다
  // 다시 켜서 알약이 깜빡이고 입력 카드와 겹쳐 보인다.
  const HIDE_CLASSES = ['folder-open', 'folder-opening', 'settings-open', 'sensitive-folder'];
  const INPUT_CLASSES = ['show-ask', 'typing', 'keyboard-open'];
  const pillHiddenNow = () => HIDE_CLASSES.some((c) => document.body.classList.contains(c));

  function placePill() {
    rafPending = false;
    if (document.hidden) return;
    // v248: screen-mode 홈에서는 fix248 한 곳만 알약 자리를 정한다(여기서는 손을 뗀다)
    if (window.__fix248 && window.__fix248.ownsPill && window.__fix248.ownsPill()) return;
    // v230: fix229가 알약 자리를 맡는 동안에는 같은 계산을 또 하지 않는다.
    // 말풍선이 알약을 가리는 경우만 가볍게 비킨다.
    if (document.documentElement.classList.contains('dc229-pill-own') &&
        !pillHiddenNow() &&
        !INPUT_CLASSES.some((c) => document.body.classList.contains(c))) {
      const pillEl = $('#guide-pill');
      const x = pillEl ? parseFloat(pillEl.style.getPropertyValue('--dc229-x')) : NaN;
      const y = pillEl ? parseFloat(pillEl.style.getPropertyValue('--dc229-y')) : NaN;
      if (isFinite(x) && isFinite(y)) {
        pillW = pillW || pillEl.offsetWidth || 168;
        pillH = pillH || pillEl.offsetHeight || 28;
        dodgeBubble(x, y);
      }
      return;
    }
    if (INPUT_CLASSES.some((c) => document.body.classList.contains(c))) return; // 입력 중 알약은 fix216 담당
    const guideEl = document.getElementById('onboarding');
    const sheetEl = document.getElementById('download-sheet');
    if ((guideEl && !guideEl.hidden) || (sheetEl && !sheetEl.hidden)) return; // 첫 안내 중 알약은 fix216 담당
    if (pillHiddenNow()) { // 폴더·설정 중에는 숨김 규칙이 먹게 인라인 표시를 푼다
      const p = $('#guide-pill');
      if (p) { p.style.removeProperty('display'); p.style.removeProperty('visibility'); p.style.removeProperty('opacity'); }
      lastPillKey = '';
      return;
    }
    const pet = $('#pet'), pill = $('#guide-pill');
    if (!pet || !pill) return;
    if (!pill.textContent.includes('바로가기')) {
      pill.innerHTML = '<span class="pill-dot" aria-hidden="true"></span>바로가기, 텍스트로 말하기';
      pillW = 0;
    }
    // v218: 옛 코드가 인라인 height·bottom을 남기면 알약이 세로로 늘어난다. 재기 전에 푼다.
    for (const prop of ['width', 'height', 'right', 'bottom']) {
      if (pill.style.getPropertyValue(prop)) pill.style.removeProperty(prop);
    }
    if (pillW > 240 || pillH > 40) { pillW = 0; pillH = 0; }
    if (!pillW) { pillW = pill.offsetWidth || 168; pillH = pill.offsetHeight || 28; }
    pillW = Math.min(pillW, Math.max(120, innerWidth - 16));
    pillH = Math.min(Math.max(pillH, 26), 32);
    const pr = pet.getBoundingClientRect();
    if (!pr.width) return;
    let left = pr.left + pr.width / 2 - pillW / 2;
    left = Math.max(8, Math.min(innerWidth - pillW - 8, left));
    let top = pr.bottom + 4;
    const maxTop = innerHeight - pillH - 104;
    if (top > maxTop) top = Math.max(8, pr.top - pillH - 6);
    top = Math.max(8, Math.min(innerHeight - pillH - 8, top));
    pill.style.setProperty('display', 'inline-flex', 'important');
    pill.style.setProperty('visibility', 'visible', 'important');
    pill.style.setProperty('opacity', '1', 'important');
    const key = Math.round(left) + ':' + Math.round(top);
    if (key === lastPillKey) return;
    lastPillKey = key;
    pill.style.transform = `translate3d(${Math.round(left)}px,${Math.round(top)}px,0)`;
    dodgeBubble(left, top);
  }
  function schedulePill() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(placePill);
  }

  // 말풍선이 알약을 가리면 말풍선만 위로 비킨다(알약은 숨기지 않는다).
  function dodgeBubble(left, top) {
    const bubble = $('#bubble');
    if (!bubble || !bubble.classList.contains('show')) return;
    bubble.style.translate = '';
    const b = bubble.getBoundingClientRect();
    if (!b.width) return;
    const overlap = b.left < left + pillW && b.right > left && b.top < top + pillH && b.bottom > top;
    if (!overlap) return;
    let dy = Math.floor(top - b.bottom - 10);
    if (b.top + dy < 56) dy = Math.max(dy, 56 - b.top);
    if (dy) bubble.style.translate = `0px ${dy}px`;
  }

  // ---- 폴더 잔상·상태 꼬임 정리 ----
  let animSeq = 0;
  function clearFolderResidue() {
    animSeq += 1;
    document.querySelectorAll('.dc215-mark,.dc215-luna,.dc215-ripple').forEach((n) => n.remove());
    document.querySelectorAll('.folder-item.dc215-pressed')
      .forEach((n) => n.classList.remove('dc215-pressed'));
    const pet = $('#pet');
    if (pet && pet.style.visibility === 'hidden') pet.style.visibility = '';
  }
  // 오버레이는 닫혔는데 상태 표시만 남아 알약이 계속 숨는 경우를 스스로 푼다.
  function healStuckState() {
    const body = document.body;
    const folderOverlay = $('#folder-overlay');
    if (folderOverlay && folderOverlay.hidden &&
        (body.classList.contains('folder-open') || body.classList.contains('sensitive-folder'))) {
      body.classList.remove('folder-open', 'sensitive-folder');
      clearFolderResidue();
    }
    const pageOverlay = $('#page-overlay');
    if (pageOverlay && pageOverlay.hidden && body.classList.contains('page-open')) {
      body.classList.remove('page-open');
    }
    const bubble = $('#bubble');
    if (bubble && !bubble.classList.contains('show') && body.classList.contains('bubble-open')) {
      body.classList.remove('bubble-open');
    }
    const settings = $('#settings');
    if (body.classList.contains('settings-open') &&
        (!settings || (!settings.classList.contains('open') && settings.hidden))) {
      body.classList.remove('settings-open');
    }
    // 폴더로 가는 상태가 4초 넘게 남고 폴더 화면도 없으면 잔류 상태로 보고 푼다.
    if (body.classList.contains('folder-opening')) {
      if (!healStuckState.openingSince) healStuckState.openingSince = Date.now();
      else if (Date.now() - healStuckState.openingSince > 4000 &&
               (!folderOverlay || folderOverlay.hidden)) {
        body.classList.remove('folder-opening');
        healStuckState.openingSince = 0;
        lastPillKey = '';
        schedulePill();
      }
    } else {
      healStuckState.openingSince = 0;
    }
  }

  // ---- 폴더 아이콘으로 가서 표시하고 톡 누르기(transform만) ----
  function itemName(el) {
    return (el.getAttribute('aria-label') || el.querySelector('.folder-item-label')?.textContent ||
      el.getAttribute('data-app') || el.getAttribute('data-name') || el.textContent || '')
      .replace(/\s+/g, ' ').trim();
  }
  function showGuide(name) {
    const bubble = $('#bubble'), bt = $('#bubble-text'), ba = $('#bubble-actions');
    if (!bubble || !bt) return;
    bubble.classList.add('show', 'dc215'); bubble.classList.remove('counting');
    bubble.style.visibility = 'visible'; bubble.style.opacity = '1';
    bt.textContent = `${name || '이 앱'}은 제가 열지 않아요.\n아이콘을 직접 눌러 주세요.`;
    if (ba) {
      ba.innerHTML = '';
      const btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = '닫기'; btn.className = 'primary';
      btn.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        bubble.classList.remove('show', 'dc215');
      });
      ba.appendChild(btn);
    }
    // 만든 목소리가 아닌 기기 기본 목소리로 말하지 않는다. 이 안내는 말풍선만 보여 준다.
  }

  function lunaGoesToIcon(el) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    clearFolderResidue();
    const seq = animSeq;
    const mark = document.createElement('div');
    mark.className = 'dc215-mark';
    mark.style.width = (r.width + 10) + 'px';
    mark.style.height = (r.height + 10) + 'px';
    mark.style.transform = `translate3d(${r.left - 5}px,${r.top - 5}px,0)`;
    document.body.appendChild(mark);

    const pet = $('#pet');
    const petRect = pet ? pet.getBoundingClientRect() : null;
    const img = pet ? pet.querySelector('img') : null;
    const endX = Math.max(6, Math.min(innerWidth - PET_W - 6, r.left + r.width - PET_W * 0.42));
    const endY = Math.max(6, Math.min(innerHeight - PET_H - 6, r.top + r.height - PET_H * 0.72));
    const startX = petRect && petRect.width ? petRect.left : endX;
    const startY = petRect && petRect.height ? petRect.top : Math.min(innerHeight - PET_H - 6, endY + 120);
    const flip = endX < startX ? -1 : 1;

    const luna = document.createElement('img');
    luna.className = 'dc215-luna'; luna.alt = '';
    if (img && img.src) luna.src = img.src;
    luna.style.transform = `translate3d(${startX}px,${startY}px,0) scaleX(${flip})`;
    document.body.appendChild(luna);
    if (pet) pet.style.visibility = 'hidden';

    const dist = Math.hypot(endX - startX, endY - startY);
    const dur = Math.max(220, Math.min(460, 200 + dist * 0.5));
    const t0 = performance.now();
    function frame(now) {
      if (seq !== animSeq) return;
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      const bob = Math.abs(Math.sin(p * Math.PI * 4)) * (1 - p) * 5;
      luna.style.transform =
        `translate3d(${startX + (endX - startX) * e}px,${startY + (endY - startY) * e - bob}px,0) scaleX(${flip})`;
      if (p < 1) { requestAnimationFrame(frame); return; }
      el.classList.add('dc215-pressed');
      const ripple = document.createElement('div');
      ripple.className = 'dc215-ripple';
      ripple.style.transform = `translate3d(${r.left + r.width / 2}px,${r.top + r.height / 2}px,0)`;
      document.body.appendChild(ripple);
      if (ripple.animate) ripple.animate(
        [{ transform: ripple.style.transform + ' scale(.5)', opacity: 1 },
         { transform: ripple.style.transform + ' scale(3.2)', opacity: 0 }],
        { duration: 420, easing: 'ease-out' });
      setTimeout(() => el.classList.remove('dc215-pressed'), 180);
      setTimeout(() => {
        if (seq !== animSeq) return;
        mark.remove(); luna.remove(); ripple.remove();
        if (pet) pet.style.visibility = '';
      }, 900);
    }
    requestAnimationFrame(frame);
  }

  document.addEventListener('pointerdown', (e) => {
    if (!e.isTrusted || !e.target.closest) return;
    const el = e.target.closest('#folder-grid .folder-item, .folder-item');
    if (!el) return;
    const name = itemName(el);
    if (name && SENSITIVE.test(name)) return;
    lunaGoesToIcon(el);
  }, true);

  document.addEventListener('click', (e) => {
    if (!e.isTrusted || !e.target.closest) return;
    const el = e.target.closest('#folder-grid .folder-item, .folder-item');
    if (!el) return;
    const name = itemName(el);
    if (name && SENSITIVE.test(name)) {
      e.preventDefault(); e.stopImmediatePropagation();
      const r = el.getBoundingClientRect();
      document.querySelectorAll('.dc215-mark').forEach((n) => n.remove());
      const mark = document.createElement('div');
      mark.className = 'dc215-mark';
      mark.style.width = (r.width + 10) + 'px';
      mark.style.height = (r.height + 10) + 'px';
      mark.style.transform = `translate3d(${r.left - 5}px,${r.top - 5}px,0)`;
      document.body.appendChild(mark);
      setTimeout(() => mark.remove(), 2600);
      showGuide(name);
    }
  }, true);

  // 말/텍스트로 폴더 안 앱을 부르면 폴더가 열린 뒤 그 아이콘으로 간다.
  let lastCommand = '', lastCommandAt = 0;
  function rememberCommand(text) {
    const t = String(text || '').trim();
    if (!t || norm(t) === norm(lastCommand)) return;
    lastCommand = t; lastCommandAt = Date.now();
    requestAnimationFrame(tryVoiceFolderIcon);
  }
  const form = $('#ask');
  if (form) form.addEventListener('submit', () => {
    const input = $('#ask-input');
    if (input) rememberCommand(input.value);
  }, true);
  const listenState = $('#listen-state');
  if (listenState) new MutationObserver(() => {
    const heard = (listenState.textContent || '').match(/[“"](.+?)[”"]/);
    if (heard && /(열어|켜|실행|눌러|찾아|표시)/.test(heard[1])) rememberCommand(heard[1]);
  }).observe(listenState, { childList: true, characterData: true, subtree: true });

  function tryVoiceFolderIcon() {
    if (!lastCommand || Date.now() - lastCommandAt > 8000) return;
    const overlay = $('#folder-overlay');
    if (!overlay || overlay.hidden) return;
    const target = norm(lastCommand.replace(/(루나야|루나|은리야|은리|동치미야|동치미)/g, '')
      .replace(/(앱|어플)?\s*(좀\s*)?(열어|켜|실행해|실행|눌러|들어가|찾아|표시해|보여)\S*$/i, ''));
    if (!target) return;
    const items = [...document.querySelectorAll('#folder-grid .folder-item')];
    const el = items.find((it) => norm(itemName(it)) === target) ||
      items.find((it) => norm(itemName(it)) && (norm(itemName(it)).includes(target) || target.includes(norm(itemName(it)))));
    if (!el) return;
    const name = itemName(el);
    lastCommand = '';
    if (SENSITIVE.test(name)) { showGuide(name); return; }
    lunaGoesToIcon(el);
  }

  // ---- 상태 변화 감시: 폴더 이동 중 배경 영상 멈춤, 닫으면 잔상 정리+알약 복귀 ----
  let wasFolderOpen = false, wasFolderOpening = false, pausedVideoByUs = false;
  function onBodyClass() {
    const body = document.body;
    const opening = body.classList.contains('folder-opening');
    const open = body.classList.contains('folder-open');
    const video = document.getElementById('bg-video');
    if (opening && !wasFolderOpening && video && !video.paused) {
      try { video.pause(); pausedVideoByUs = true; } catch (e) {}
    }
    if (!opening && !open && pausedVideoByUs && video && video.paused && !document.hidden) {
      pausedVideoByUs = false;
      try { const p = video.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    }
    if (!opening && !open && (wasFolderOpening || wasFolderOpen)) {
      clearFolderResidue();
      healStuckState();
      lastPillKey = '';
      schedulePill();
      tryVoiceFolderIcon();
    }
    if (open && !wasFolderOpen) requestAnimationFrame(tryVoiceFolderIcon);
    wasFolderOpening = opening;
    wasFolderOpen = open;
    if (!opening && !open) schedulePill();
  }
  new MutationObserver(onBodyClass)
    .observe(document.body, { attributes: true, attributeFilter: ['class'] });
  const hop = $('#hop');
  if (hop) new MutationObserver(() => fitCurrentImage())
    .observe(hop, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'class'] });
  const bubble = $('#bubble');
  if (bubble) new MutationObserver(() => schedulePill())
    .observe(bubble, { attributes: true, attributeFilter: ['class'] });

  const pageOverlayEl = $('#page-overlay');
  if (pageOverlayEl) new MutationObserver(() => {
    healStuckState(); lastPillKey = ''; schedulePill();
    setTimeout(() => { lastPillKey = ''; schedulePill(); }, 240); // 페이지 넘김 애니메이션이 끝난 뒤에도 몸 아래에 맞춘다
  }).observe(pageOverlayEl, { attributes: true, attributeFilter: ['hidden', 'class'] });
  ['pointerup', 'touchend'].forEach((t) => document.addEventListener(t, () => {
    setTimeout(() => { healStuckState(); lastPillKey = ''; schedulePill(); }, 240);
  }, true));
  ['pageshow', 'focus', 'resize', 'orientationchange', 'hashchange', 'popstate']
    .forEach((t) => window.addEventListener(t, () => {
      pillW = 0; lastPillKey = ''; badge(); healStuckState(); fitCurrentImage(); schedulePill();
    }));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { badge(); healStuckState(); schedulePill(); checkUpdate(); }
  });
  document.addEventListener('click', () => schedulePill(), true);
  // 몸이 자율 이동한 뒤 알약이 따라붙게 하는 가벼운 확인(값이 같으면 쓰지 않는다).
  setInterval(() => { if (!document.hidden) { badge(); if (!pillHiddenNow()) schedulePill(); } }, 700);

  // ---- 움직임 다듬기: 크기 떨림 줄이기, 방향 그림 디코딩 미리 하기 ----
  // 본체가 매 프레임 넣는 몸 눌림 배율을 0.96~1.04 안으로만 허용해
  // 제자리에서 커졌다 작아졌다 하는 떨림과 형태 깨짐을 줄인다.
  const clampScale = (v) => {
    const n = Number(v);
    if (!isFinite(n) || n === 0) return v;
    const sign = n < 0 ? -1 : 1;
    return String(sign * Math.max(0.96, Math.min(1.04, Math.abs(n))));
  };
  let lastHopTransform = '';
  function smoothHopTransform() {
    const hop = $('#hop');
    if (!hop || !hop.style.transform || hop.style.transform === lastHopTransform) return;
    const next = hop.style.transform
      .replace(/scale\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)/g,
        (all, x, y) => `scale(${clampScale(x)}, ${clampScale(y)})`)
      .replace(/skewX\(\s*-?[\d.]+deg\s*\)/g, 'skewX(0deg)');
    if (next !== hop.style.transform) hop.style.transform = next;
    lastHopTransform = hop.style.transform;
  }
  const hopEl = $('#hop');
  if (hopEl) new MutationObserver(smoothHopTransform)
    .observe(hopEl, { attributes: true, attributeFilter: ['style'] });
  // 몸이 움직이는 동안 알약이 700ms 간격으로 점프하지 않고 프레임마다 따라붙는다.
  const petEl = $('#pet');
  if (petEl) new MutationObserver(() => { if (!pillHiddenNow()) schedulePill(); })
    .observe(petEl, { attributes: true, attributeFilter: ['style'] });
  // 방향·표정 그림은 한 번 본 것을 디코딩해 둬서 바꿀 때 끊기지 않게 한다.
  const decoded = new Map();
  function keepDecoded(img) {
    const src = img.currentSrc || img.src;
    if (!src || decoded.has(src)) return;
    const keep = new Image();
    keep.decoding = 'async';
    keep.src = src;
    if (keep.decode) keep.decode().catch(() => {});
    decoded.set(src, keep);
    if (decoded.size > 48) decoded.delete(decoded.keys().next().value);
  }
  if (hopEl) new MutationObserver(() => {
    const img = $('#hop img.mongle-img');
    if (img) { img.decoding = 'async'; keepDecoded(img); }
  }).observe(hopEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });

  // ---- 자동 업데이트: 고정 링크 뒤에서 새 버전을 확인해 갈아탄다 ----
  let checking = false;
  async function checkUpdate() {
    if (checking || document.hidden) return;
    checking = true;
    try {
      const res = await fetch('index.html?check=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return;
      const m = (await res.text()).match(/app\.js\?v=(\d+)/);
      if (!m || Number(m[1]) <= CURRENT) return;
      // v221: 사용자가 입력·설정·폴더를 쓰는 중이거나 긴 말풍선(계획 등)을
      // 읽는 중이면 업데이트 재로딩으로 화면을 끊지 않는다. 다음 확인 때 다시 본다.
      const busy = document.body && /\b(typing|keyboard-open|settings-open|folder-open|folder-opening|show-ask|picking|carrying)\b/.test(document.body.className || '');
      const longBubble = document.querySelector('#bubble.long');
      const focused = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName || '');
      if (busy || focused || (longBubble && longBubble.offsetParent !== null)) return;
      const key = 'mongle.upd' + CURRENT;
      const prev = sessionStorage.getItem(key) || '';
      const parts = prev.split(':');
      let tries = parts[0] === m[1] ? Number(parts[1] || 0) : 0;
      const sinceTry = parts[2] ? Date.now() - Number(parts[2]) : Infinity;
      // v221: 재로딩해도 버전이 안 오르면 CDN 반영 지연일 수 있다.
      // 1분마다 다시 열지 말고 최소 5분 간격, 3회 실패 뒤에는 30분 쉬어
      // 말풍선·계획이 사라지는 재로딩 루프를 막는다.
      if (tries >= 1 && sinceTry < 300000) return;
      if (sinceTry > 1800000) tries = 0;
      if (tries >= 3) return;
      sessionStorage.setItem(key, m[1] + ':' + (tries + 1) + ':' + Date.now());
      const jobs = [];
      if ('caches' in window) jobs.push(caches.keys()
        .then((ks) => Promise.all(ks.map((k) => caches.delete(k)))));
      if ('serviceWorker' in navigator) jobs.push(navigator.serviceWorker.getRegistrations()
        .then((rs) => Promise.all(rs.map((r) => r.unregister()))));
      await Promise.allSettled(jobs);
      location.replace(location.pathname + '?u=' + m[1] + '&t=' + Date.now());
    } catch (e) { /* 인터넷 없으면 다음 확인 때 */ }
    finally { checking = false; }
  }
  try {
    navigator.serviceWorker?.register('sw.js?v=' + CURRENT, { updateViaCache: 'none' })
      .then((r) => r.update && r.update()).catch(() => {});
  } catch (e) {}
  setInterval(checkUpdate, 60000);

  badge();
  healStuckState();
  fitCurrentImage();
  schedulePill();
})();
