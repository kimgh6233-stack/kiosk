// v212: 화면·자세가 바뀌어도 루나 몸 크기와 알약이 일정하게 유지된다.
//
// 찾은 원인 두 가지:
// 1) 알약: v211이 #settings를 "보이는지"로 검사했는데, 설정창은 닫혀 있어도
//    화면 전체를 덮는 고정 요소라 항상 보이는 것으로 판단됐다. 그래서 알약을
//    강제로 보여 주는 표시가 한 번도 켜지지 않았고, 옆 페이지(page-open)와
//    말풍선(bubble-open)에서는 본체 CSS가 알약을 숨긴 채로 남았다.
//    고침: 설정은 settings-open/open 표시로만 판단한다.
// 2) 크기: 몸 상자는 104x120으로 고정돼 있었지만, 그림마다 투명 여백과
//    가로세로 비율이 달라 object-fit:contain에서는 정면 그림이 옆모습보다
//    작게 보였다. 고침: 그림의 실제 몸(투명하지 않은 부분) 크기를 재서,
//    자세와 무관하게 몸 높이가 같아지게 그림 크기와 자리를 맞춘다.
// 폴더·설정·입력·키보드 중에는 기존대로 알약을 숨긴다.
// 실제 아이폰 확인 전 완료가 아니다.
(() => {
  if (window.__fix212) return;
  window.__fix212 = true;
  try { navigator.serviceWorker?.register('sw.js?v=212', { updateViaCache: 'none' }).then(r => r.update && r.update()).catch(() => {}); } catch (e) {}

  const $ = (s) => document.querySelector(s);
  const PET_W = 104, PET_H = 120;
  const BODY_H = 106;      // 두 발 자세 몸 높이(투명 여백 제외)
  const BODY_MAX_W = 118;  // 몸 너비가 이보다 넓어지면 너비 기준으로 줄인다
  const QUAD_W = 118;      // 네 발 자세는 몸 너비 기준으로 맞춘다

  const style = document.createElement('style');
  style.id = 'dc212-fixed-size-pill';
  style.textContent = `
    /* 몸 상자 고정: 홈 페이지·말풍선·폴더·입력·사진 바탕 상태와 무관하게 104x120 */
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
    html body #flip, html body #hop {
      width:100% !important; height:100% !important;
      min-width:100% !important; min-height:100% !important;
      max-width:100% !important; max-height:100% !important;
      scale:1 !important; overflow:visible !important;
    }
    /* 그림 크기는 아래 JS가 몸 실측으로 넣는다. 앞선 contain·quad 확대 규칙이
       자세마다 크기를 바꾸지 못하게 여기서 한 번에 되돌린다. */
    html body #pet #hop img.mongle-img, html body #pet #hop img.mongle-img.quad {
      position:absolute !important;
      object-fit:fill !important; object-position:50% 100% !important;
      max-width:none !important; max-height:none !important;
      min-width:0 !important; min-height:0 !important;
      scale:1 !important; animation:none !important;
    }
    .dc208-luna { object-fit:fill !important; scale:1 !important; animation:none !important; }

    /* 알약: 홈 페이지가 바뀌거나 말풍선이 떠도 몸 아래에 항상 보인다.
       자리는 아래 JS가 루나 몸 중심 아래로 계산해 넣는다. */
    html.dc212-pill body #guide-pill {
      display:inline-flex !important; visibility:visible !important;
      opacity:1 !important; pointer-events:auto !important;
      position:fixed !important; z-index:9998 !important;
      left:var(--dc212-pill-left, 50%) !important;
      top:var(--dc212-pill-top, auto) !important;
      transform:none !important; white-space:nowrap !important;
    }
  `;
  document.head.appendChild(style);

  function badge() {
    let b = document.getElementById('dc-version-badge');
    if (!b && document.body) {
      b = document.createElement('div'); b.id = 'dc-version-badge';
      b.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 6px);right:8px;z-index:2147483000;font:700 11px system-ui;color:#fff;background:rgba(0,0,0,.45);border-radius:999px;padding:2px 7px;pointer-events:none';
      document.body.appendChild(b);
    }
    if (b && b.textContent !== ('v' + (window.__DONGCHIMI_VERSION__ || 228))) b.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
    for (const id of ['ver-badge', 'ver']) {
      const v = document.getElementById(id);
      if (v && v.textContent !== ('v' + (window.__DONGCHIMI_VERSION__ || 228))) v.textContent = 'v' + (window.__DONGCHIMI_VERSION__ || 228);
    }
  }

  // ---- 그림 몸 실측: 투명 여백을 빼고 실제 몸이 차지하는 비율을 잰다 ----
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
        bboxCache.set(key, null); // 못 재면 기존 contain 크기로 둔다
      }
      analyzing.delete(key);
      tidy();
    };
    probe.onerror = () => { bboxCache.set(key, null); analyzing.delete(key); };
    probe.src = src;
  }

  // 몸 높이가 자세와 무관하게 같아지게 그림 요소 크기와 자리를 맞춘다.
  // 발(몸 아래쪽)은 상자 아래에, 몸 중심은 상자 가운데에 둔다.
  function fitImage(img, boxW, boxH) {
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
    const left = boxW / 2 - (box.left * elW + bodyW / 2);
    const top = boxH - (box.top * elH + bodyH);
    const set = (prop, value) => {
      const v = Math.round(value * 10) / 10 + 'px';
      if (img.style.getPropertyValue(prop) !== v) img.style.setProperty(prop, v, 'important');
    };
    set('width', elW); set('height', elH); set('left', left); set('top', top);
    img.style.setProperty('right', 'auto', 'important');
    img.style.setProperty('bottom', 'auto', 'important');
    img.style.setProperty('inset', 'auto', 'important');
    set('left', left); set('top', top);
  }

  const overlap = (a, b) => a.width && b.width && a.left < b.right && a.right > b.left &&
    a.top < b.bottom && a.bottom > b.top;

  function pillShouldShow() {
    if (document.hidden) return false;
    const body = document.body;
    // 폴더·설정·입력·키보드·민감 폴더 중에는 기존대로 숨긴다.
    // 설정창은 닫혀 있어도 화면 전체 요소라, 보이는지가 아니라 open 표시로 판단한다.
    if (body.classList.contains('folder-open') || body.classList.contains('folder-opening') ||
        body.classList.contains('sensitive-folder') || body.classList.contains('settings-open') ||
        body.classList.contains('show-ask') || body.classList.contains('typing') ||
        body.classList.contains('keyboard-open')) return false;
    const settings = $('#settings');
    if (settings && settings.classList.contains('open')) return false;
    for (const s of ['#onboarding', '#download-sheet', '#folder-overlay']) {
      const el = $(s);
      if (el && !el.hidden) return false;
    }
    if (document.activeElement && document.activeElement.id === 'ask-input') return false;
    return true;
  }

  function tidy() {
    badge();
    const pet = $('#pet');
    const pill = $('#guide-pill');
    if (!pet || !pill) return;

    // 본체가 인라인으로 넣는 65/72px 너비를 모든 화면에서 104x120으로 되돌린다.
    pet.style.setProperty('width', PET_W + 'px', 'important');
    pet.style.setProperty('height', PET_H + 'px', 'important');

    // 자세 그림 실측 맞춤 + 크기 바꾸는 애니메이션 취소
    const img = $('#hop img.mongle-img');
    if (img) {
      if (img.getAnimations) img.getAnimations().forEach((a) => a.cancel());
      fitImage(img, PET_W, PET_H);
    }
    document.querySelectorAll('.dc208-luna').forEach((luna) => {
      if (luna.getAnimations) luna.getAnimations().forEach((a) => a.cancel());
      fitImage(luna, PET_W, PET_H);
    });

    if (!pill.textContent.includes('바로가기')) {
      pill.innerHTML = '<span class="pill-dot" aria-hidden="true"></span>바로가기, 텍스트로 말하기';
    }
    const show = pillShouldShow();
    document.documentElement.classList.toggle('dc212-pill', show);
    if (!show) return;

    // 본체가 인라인으로 숨겨 놓은 값을 되돌린다.
    pill.style.setProperty('display', 'inline-flex', 'important');
    pill.style.setProperty('visibility', 'visible', 'important');
    pill.style.setProperty('opacity', '1', 'important');
    pill.style.setProperty('pointer-events', 'auto', 'important');

    // 알약을 루나 몸 중심 바로 아래에 붙이고, 화면·독·검색을 벗어나지 않게 가둔다.
    const pr = pet.getBoundingClientRect();
    const pw = pill.offsetWidth || 168;
    const ph = pill.offsetHeight || 28;
    let left = pr.left + pr.width / 2 - pw / 2;
    left = Math.max(8, Math.min(innerWidth - pw - 8, left));
    let top = pr.bottom + 4;
    const maxTop = innerHeight - ph - 104; // 검색·독 위쪽까지만
    if (top > maxTop) top = Math.max(8, pr.top - ph - 6); // 아래 자리가 없으면 몸 위쪽
    top = Math.max(8, Math.min(innerHeight - ph - 8, top));
    document.documentElement.style.setProperty('--dc212-pill-left', Math.round(left) + 'px');
    document.documentElement.style.setProperty('--dc212-pill-top', Math.round(top) + 'px');

    // 말풍선이 알약을 가리면 말풍선을 위로 비킨다(알약을 숨기지 않는다).
    const bubble = $('#bubble');
    if (bubble && bubble.classList.contains('show')) {
      const pillRect = { left, right: left + pw, top, bottom: top + ph, width: pw, height: ph };
      bubble.style.translate = '';
      const b = bubble.getBoundingClientRect();
      if (b.width && overlap(b, pillRect)) {
        let dy = Math.floor(pillRect.top - b.bottom - 10);
        if (b.top + dy < 56) dy = Math.max(dy, 56 - b.top);
        bubble.style.translate = dy ? `0px ${dy}px` : '';
      }
    }
  }

  ['pageshow', 'focus', 'resize', 'orientationchange', 'hashchange', 'popstate']
    .forEach((t) => window.addEventListener(t, () => { tidy(); setTimeout(tidy, 120); }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tidy(); });
  document.addEventListener('click', () => setTimeout(tidy, 40), true);
  setInterval(tidy, 150);
  tidy();
})();
