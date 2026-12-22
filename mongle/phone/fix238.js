// v238: 아이폰 동치미 v237 실기기 제보(2026-12-23 06:59 녹화) 네 가지 겹침 수정.
//  1) '바로가기, 텍스트로 말하기' 알약이 '검색' 버튼·하단 독 위를 가림
//     → 사진 바탕(screen-mode) 홈에서 알약을 검색 버튼 위 16px·독 위 12px 안전 띠에 고정하고,
//        유결 발밑에 두면 유결을 덮을 때는 좌우 옆으로 비킨다(가로 중앙 정렬과 같은 자리가 된다).
//  2) 하얀 말풍선이 유결 얼굴·머리·몸을 가림
//     → app.js는 몸 상자를 65×109로 계산하지만 실제 #pet은 104×120(fix211·fix212)에 그림 알파가
//        그 안에 더 넓게 퍼져 있어 말풍선이 몸 안쪽에 붙었다. 여기서는 실제 그림(#hop img)의
//        보이는 몸(알파 범위)을 재서 정수리 위 12px 또는 좌/우 12px 옆, 알약·검색 띠·위젯·폴더를
//        피한 자리로 말풍선을 옮긴다.
//  3) 좌측 하단 접근성 버튼이 독 왼쪽 폴더 모서리에 겹침
//     → 사진 바탕에서는 독 바깥 위 빈 띠(독 위 10px)로 올린다.
//  4) 우측 상단 v배지·유결 이름표가 화면 끝·시계 위젯 모서리에 바짝 붙음
//     → 우측 16px 안쪽, 배지 바로 아래에 이름표를 작게 둔다.
// 화면 구조·디자인·걷기·말풍선 내용은 바꾸지 않는다.
(() => {
  if (window.__fix238) return;
  window.__fix238 = true;

  const style = document.createElement('style');
  style.id = 'dc-fix238';
  style.textContent = `
    /* 1) 알약: 사진 바탕 홈에서는 안전 띠에 고정 (좌표는 fix238.js가 --dc238-px/py로 정한다) */
    html body.screen-mode #stage > #guide-pill.dc238-pill{
      transform: translate3d(var(--dc238-px, 8px), var(--dc238-py, 100px), 0) !important;
      left: 0 !important; top: 0 !important; right: auto !important; bottom: auto !important;
      translate: none !important;
    }
    /* 2) 말풍선: 유결 보이는 몸(그림 알파)과 12px 이상 떨어진 자리 */
    html body #bubble.dc238-pos.show{
      transform: translate3d(var(--dc238-bx, 0px), var(--dc238-by, 0px), 0) !important;
      translate: none !important; margin: 0 !important;
    }
    html body #bubble.dc238-pos.dc238-above::after{
      left: var(--dc238-tailx, 50%) !important; right: auto !important;
      top: auto !important; bottom: -6px !important; margin: 0 0 0 -6px !important;
    }
    html body #bubble.hint.dc238-pos.dc238-above::after{ bottom: -4px !important; margin-left: -4.5px !important; }
    html body #bubble.dc238-pos.dc238-side-right::after{
      left: -6px !important; right: auto !important;
      top: var(--dc238-taily, 50%) !important; bottom: auto !important; margin: -6px 0 0 0 !important;
    }
    html body #bubble.dc238-pos.dc238-side-left::after{
      left: auto !important; right: -6px !important;
      top: var(--dc238-taily, 50%) !important; bottom: auto !important; margin: -6px 0 0 0 !important;
    }
    html body #bubble.hint.dc238-pos.dc238-side-right::after{ left: -4px !important; }
    html body #bubble.hint.dc238-pos.dc238-side-left::after{ right: -4px !important; }
    /* 3) 접근성 버튼: 사진 바탕에서는 독 바깥 위 빈 띠(독 위 10px)로 */
    html body.screen-mode #daepa-a11y-btn{
      bottom: calc(12.7vh + 10px) !important;
    }
    /* 4) 배지·이름표: 우측 16px 안쪽, 배지 바로 아래에 이름표 */
    html body #dc-version-badge.dc238-badge{
      top: calc(env(safe-area-inset-top, 0px) + 2px) !important;
      right: 16px !important;
      padding: 2px 7px !important; font-size: 10.5px !important; line-height: 1.1 !important;
    }
    html body.screen-mode #dc-nameplate.dc238-plate{
      left: auto !important; right: 16px !important;
      top: calc(env(safe-area-inset-top, 0px) + 20px) !important;
      padding: 3px 10px !important; font-size: 12.5px !important; line-height: 1.15 !important;
    }
  `;
  document.head.appendChild(style);

  const badgeEl = document.getElementById('dc-version-badge');
  if (badgeEl) badgeEl.classList.add('dc238-badge');
  document.querySelectorAll('#dc-nameplate').forEach((n) => n.classList.add('dc238-plate'));

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const overlapArea = (a, b) => {
    const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? w * h : 0;
  };
  const rectOf = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
  };

  // 유결이 그려지는 몸 상자(#pet 104×120, fix211·fix212) 안에서 그림(384×480, 높이에 맞춤)의
  // 보이는 몸(알파 합집합: 가로 10.16%~90.10%, 세로 9.38%~90.83%) 자리를 잰다.
  // 그림의 #hop 숨쉬기·점프 배율에 따라 상자가 5~10px 흔들리므로, 흔들리지 않는 #pet 상자로 잰다.
  const CHAR_GAP = 16;   // 유결 몸과 말풍선 사이 최소 간격(흔들림 여유 포함, 요구 12px 이상)
  function charBox() {
    const pet = document.getElementById('pet');
    if (!pet) return null;
    const r = pet.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return null;
    const ch = r.height * 0.98;          // #hop 배율 0.98
    const cw = ch * (384 / 480);
    const cx = r.left + r.width / 2;
    const top = r.bottom - ch;
    let x0 = cx - cw / 2 + cw * 0.1016, x1 = cx - cw / 2 + cw * 0.9010;
    let y0 = top + ch * 0.0938, y1 = top + ch * 0.9083;
    // 숨쉬기·점프로 그림이 늘어나면 그만큼 상자를 넓혀 실제 보이는 몸을 다 덮는다.
    const img = document.querySelector('#hop img.mongle-img');
    if (img) {
      const ir = img.getBoundingClientRect();
      if (ir.width > 4 && ir.height > 4) {
        const ar = 384 / 480;
        let iw, ih, ix, iy;
        if (ir.width / ir.height >= ar) { ih = ir.height; iw = ih * ar; ix = ir.left + (ir.width - iw) / 2; iy = ir.top; }
        else { iw = ir.width; ih = iw / ar; ix = ir.left; iy = ir.bottom - ih; }
        x0 = Math.min(x0, ix + iw * 0.1016); x1 = Math.max(x1, ix + iw * 0.9010);
        y0 = Math.min(y0, iy + ih * 0.0938); y1 = Math.max(y1, iy + ih * 0.9083);
      }
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  function pillVisible(pill) {
    if (!pill) return false;
    const cs = getComputedStyle(pill);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    const r = pill.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  }

  // ---------- 1) 알약 ----------
  function placePill() {
    const pill = document.getElementById('guide-pill');
    if (!pill) return;
    const b = document.body.classList;
    const off = !b.contains('screen-mode') || b.contains('device-frame-on')
      || b.contains('folder-open') || b.contains('folder-opening') || b.contains('settings-open') || b.contains('sensitive-folder')
      || b.contains('show-ask') || b.contains('typing') || b.contains('keyboard-open')
      || b.contains('page-open') || document.body.dataset.homePage === '1' || document.body.dataset.homePage === '2';
    if (off) { pill.classList.remove('dc238-pill'); return; }
    const cb = charBox() || rectOf(document.getElementById('pet'));
    if (!cb) { pill.classList.remove('dc238-pill'); return; }
    const vw = innerWidth, vh = innerHeight;
    const pw = pill.offsetWidth || 170, ph = pill.offsetHeight || 26;
    const cx = cb.x + cb.w / 2, cbR = cb.x + cb.w, cbB = cb.y + cb.h;
    // 사진 속 검색 버튼은 화면 위에서 81.3%, 독은 87.34% 지점에서 시작한다(실기기 화면 비율).
    const searchTop = vh * 0.813;
    const dockTop = vh * 0.8734;
    const bottomLimit = Math.min(searchTop - 16, dockTop - 12);
    let x = Math.round(clamp(cx - pw / 2, 8, Math.max(8, vw - 8 - pw)));
    let y = Math.round(cbB + 5);
    if (y + ph > bottomLimit) {
      y = Math.round(bottomLimit - ph);
      if (x < cbR + 8 && x + pw > cb.x - 8) {   // 발밑에 두면 유결을 덮는 자리 → 좌우 옆으로
        const leftX = Math.round(cb.x - CHAR_GAP - pw);
        const rightX = Math.round(cbR + CHAR_GAP);
        if (leftX >= 8) x = leftX;
        else if (rightX + pw <= vw - 8) x = rightX;
        else {
          const roomL = cb.x - CHAR_GAP - 8, roomR = (vw - 8) - (cbR + CHAR_GAP);
          x = roomL >= roomR ? 8 : Math.round(vw - 8 - pw);
        }
        if (x < cbR + 4 && x + pw > cb.x - 4) {   // 그래도 겹치면 정수리 위로
          y = Math.round(Math.max(10, cb.y - CHAR_GAP - ph));
          x = Math.round(clamp(cx - pw / 2, 8, Math.max(8, vw - 8 - pw)));
        }
      }
    }
    if (y < 10) y = 10;
    pill.classList.add('dc238-pill');
    pill.style.setProperty('--dc238-px', x + 'px');
    pill.style.setProperty('--dc238-py', y + 'px');
  }

  // ---------- 2) 말풍선 ----------
  function placeBubble() {
    const bubble = document.getElementById('bubble');
    if (!bubble) return;
    const b = document.body.classList;
    const bad = !bubble.classList.contains('show') || bubble.classList.contains('fixed') || bubble.classList.contains('has-field')
      || b.contains('folder-open') || b.contains('folder-opening') || b.contains('settings-open') || b.contains('page-open')
      || b.contains('show-ask') || b.contains('typing') || b.contains('keyboard-open')
      || b.contains('picking') || b.contains('carrying') || b.contains('wait-tap') || b.contains('naming') || b.contains('sensitive-folder');
    if (bad) {
      bubble.classList.remove('dc238-pos', 'dc238-above', 'dc238-side-left', 'dc238-side-right');
      return;
    }
    const cb = charBox();
    if (!cb) return;
    const stageEl = document.getElementById('stage');
    const sr = stageEl.getBoundingClientRect();
    const vw = innerWidth, vh = innerHeight;
    const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
    if (bw < 4 || bh < 4) return;
    const inScreen = b.contains('screen-mode');
    const topLimit = inScreen ? 6 : Math.max(6, sr.top + 6);
    const maxY = Math.max(topLimit, vh - 6 - bh);
    const cbR = cb.x + cb.w, cbB = cb.y + cb.h;
    const cxMid = cb.x + cb.w / 2, cyMid = cb.y + cb.h / 2;

    // 피해야 할 자리
    const charPad = { x: cb.x - (CHAR_GAP - 1), y: cb.y - (CHAR_GAP - 1), w: cb.w + 2 * (CHAR_GAP - 1), h: cb.h + 2 * (CHAR_GAP - 1) };   // 몸과 최소 간격 확보용
    const pill = document.getElementById('guide-pill');
    const pillR = pillVisible(pill) ? rectOf(pill) : null;
    const plates = [];
    document.querySelectorAll('#dc-nameplate, #dc-version-badge').forEach((el) => {
      if (getComputedStyle(el).display === 'none' || getComputedStyle(el).visibility === 'hidden') return;
      const r = rectOf(el); if (r) plates.push(r);
    });
    const soft = [];
    if (inScreen) {
      document.querySelectorAll('#folder-thumbs .layout-cell').forEach((el) => {
        if (el.classList.contains('dock-cell')) return;
        const r = rectOf(el); if (r) soft.push({ r, w: 10 });
      });
      document.querySelectorAll('.live-widget').forEach((el) => { const r = rectOf(el); if (r) soft.push({ r, w: 14 }); });
      // 사진 속 달력·시계 위젯 자리(비율)
      soft.push({ r: { x: vw * 0.034, y: vh * 0.053, w: vw * 0.456, h: vh * 0.217 }, w: 14 });
      soft.push({ r: { x: vw * 0.515, y: vh * 0.053, w: vw * 0.441, h: vh * 0.217 }, w: 14 });
    } else {
      document.querySelectorAll('#default-home button').forEach((el) => { const r = rectOf(el); if (r) soft.push({ r, w: 10 }); });
    }
    const band = inScreen ? { x: 0, y: vh * 0.813 - 8, w: vw, h: vh } : null;   // 검색·독 띠

    const spots = [
      { kind: 'above', x: Math.round(clamp(cxMid - bw / 2, 8, Math.max(8, vw - 8 - bw))), y: Math.round(cb.y - CHAR_GAP - bh), bias: 0 },
    ];
    const sideY = Math.round(clamp(cyMid - bh / 2, topLimit, maxY));
    for (const kind of ['side-right', 'side-left']) {
      const sx = Math.round(kind === 'side-right' ? cbR + CHAR_GAP : cb.x - CHAR_GAP - bw);
      spots.push({ kind, x: sx, y: sideY, bias: 2500 });
      // 알약과 겹치면 알약 위로 올린 옆자리도 후보로 본다
      if (pillR) {
        const y2 = Math.round(pillR.y - 6 - bh);
        if (y2 >= topLimit && Math.abs(y2 - sideY) > 4) spots.push({ kind, x: sx, y: y2, bias: 2600 });
      }
    }
    let best = null;
    for (const sp of spots) {
      if (sp.x < 6 || sp.x + bw > vw - 6) continue;
      const rc = { x: sp.x, y: sp.y, w: bw, h: bh };
      let score = sp.bias;
      if (sp.y < topLimit) score += (topLimit - sp.y) * 4000 + 4000;
      if (sp.y + bh > vh - 6) score += (sp.y + bh - (vh - 6)) * 4000 + 4000;
      const oc = overlapArea(rc, charPad);
      if (oc > 0) score += 500000 + oc * 90;                        // 유결 몸과 12px 미만
      if (pillR) {
        const op = overlapArea(rc, { x: pillR.x - 4, y: pillR.y - 4, w: pillR.w + 8, h: pillR.h + 8 });
        if (op > 0) score += 900000 + op * 120;                     // 알약 가림
      }
      if (band) {
        const ob = overlapArea(rc, band);
        if (ob > 0) score += 900000 + ob * 120;                     // 검색·독 띠
      }
      for (const p of plates) { const o = overlapArea(rc, p); if (o > 0) score += 3000 + o * 20; }
      for (const s of soft) { const o = overlapArea(rc, s.r); if (o > 0) score += o * s.w; }
      sp.score = Math.round(score);
      if (!best || score < best.score) best = { ...sp, score };
    }
    if (!best) return;
    window.__dc238dbg = { kind: best.kind, x: best.x, y: best.y, bw, bh, cb, scores: spots.map((sp) => ({ kind: sp.kind, x: sp.x, y: sp.y, s: sp.score })), final: Math.round(best.score), pillR };
    bubble.classList.add('dc238-pos');
    bubble.classList.toggle('dc238-above', best.kind === 'above');
    bubble.classList.toggle('dc238-side-right', best.kind === 'side-right');
    bubble.classList.toggle('dc238-side-left', best.kind === 'side-left');
    bubble.style.setProperty('--dc238-bx', Math.round(best.x - sr.left) + 'px');
    bubble.style.setProperty('--dc238-by', Math.round(best.y - sr.top) + 'px');
    if (best.kind === 'above') {
      bubble.style.setProperty('--dc238-tailx', Math.round(clamp(cxMid - best.x, 16, Math.max(16, bw - 16))) + 'px');
    } else {
      bubble.style.setProperty('--dc238-taily', Math.round(clamp(cyMid - best.y, 16, Math.max(16, bh - 16))) + 'px');
    }
  }

  function tick238() {
    try { placePill(); placeBubble(); } catch (e) { /* 다음 차례에 다시 */ }
  }
  setInterval(tick238, 120);
  addEventListener('resize', tick238);
  addEventListener('orientationchange', tick238);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick238(); });
  // 유결이 걷거나 뛰는 동안에는 한 프레임마다 따라가 알약·말풍선이 몸에서 떨어지지 않게 한다.
  let lastPetKey = '';
  function followPet() {
    try {
      const pet = document.getElementById('pet');
      const key = pet ? (pet.style.transform + '|' + pet.style.translate) : '';
      if (key !== lastPetKey) { lastPetKey = key; tick238(); }
    } catch (e) { /* 다음 프레임에 다시 */ }
    requestAnimationFrame(followPet);
  }
  requestAnimationFrame(followPet);
  tick238();
})();
